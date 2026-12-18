// Career paths, a single career, and role readiness.
import { careers, projects } from '../data.js';
import { careerHref, esc, techHref } from '../lib/html.js';
import { STATUS_NAMES, roleReadiness } from '../lib/progress.js';
import * as store from '../store.js';
import { frame, pageHeader } from './layout.js';
import { projectCard } from './projects.js';

const readinessBar = (percent, label) =>
  `<div class="bar-wrap" role="progressbar" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><div class="bar-fill" style="--progress:${percent}%"></div></div>`;

export function careersPage() {
  const progress = store.getProgress();
  const shared = careers.map((career) => career.requirements).reduce((a, b) => a.filter((skill) => b.includes(skill)));
  const cards = careers
    .map((career) => {
      const result = roleReadiness(progress, projects, career);
      return `<article class="career-card"><div class="eyebrow">CAREER PATH · ${career.requirements.length} CORE SKILLS</div><h2>${esc(career.title)}</h2><p>${esc(career.summary)}</p>
        <div class="readiness-line"><strong>${result.percent}%</strong><span>${result.ready} skills demonstrated with evidence</span></div>${readinessBar(result.percent, `${career.title} readiness`)}
        <a class="primary-btn" href="${careerHref(career.id)}">Explore this path <span aria-hidden="true">↗</span></a></article>`;
    })
    .join('');
  return frame(`<div class="content">
    ${pageHeader('CAREER NAVIGATION', 'One foundation. Different directions.', 'Explore role paths that share core skills, then compare where each specialization leads.')}
    <div class="shared-foundation"><div class="eyebrow">SHARED FOUNDATION</div><h2>Skills that travel with you</h2><div class="tech-chips">${shared.map((name) => `<a class="tech-chip" href="${techHref(name)}">${esc(name)} <span aria-hidden="true">↗</span></a>`).join('')}</div></div>
    <div class="career-grid">${cards}</div>
    <div class="aside-card overlap-card"><h2>How branching works</h2><p>Shared foundations remain shared. A path adds its own focus and suggested projects; switching interests doesn’t erase the skills you have already recorded.</p></div>
  </div>`);
}

export function careerPage(careerId) {
  const career = careers.find((item) => item.id === careerId);
  if (!career) return careersPage();
  const progress = store.getProgress();
  const profile = store.getProfile() || {};
  const result = roleReadiness(progress, projects, career);
  const related = projects.filter((project) => career.projects.includes(project.id));
  const isTarget = profile.targetCareer === career.id;
  return frame(`<div class="content"><a class="back-link" href="#careers">← All career paths</a>
    <div class="career-hero"><div class="eyebrow">CAREER PATH</div><h1>${esc(career.title)}</h1><p>${esc(career.summary)}</p>
      <button class="outline-btn" data-action="set-career" data-target-career="${esc(career.id)}" aria-pressed="${isTarget}">${isTarget ? '✓ Target path selected' : 'Set as my target path'}</button>
      <div class="readiness-line"><strong>${result.percent}%</strong><span>of this path’s core skills have both a demonstrated status and recorded evidence</span></div>${readinessBar(result.percent, `${career.title} readiness`)}
      <p class="muted-note">This is a planning estimate based on your own records, not a prediction of hiring outcomes.</p></div>
    <div class="dash-grid">
      <section class="panel"><div class="panel-head"><h2>What this role involves</h2></div><ul class="plain-list">${career.responsibilities.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>
        <div class="panel-head section-spacer"><h2>Possible progression</h2></div><p class="body-copy">${esc(career.progression)}</p></section>
      <section class="panel"><div class="panel-head"><h2>Skills for this path</h2><span class="stat-label">Evidence-aware view</span></div>
        <div class="requirement-list">${result.rows.map((row) => `<div class="requirement-row"><a class="quiet-link" href="${techHref(row.name)}">${esc(row.name)}</a><span class="requirement-status ${row.evidenced ? 'evidenced' : ''}">${row.evidenced ? 'EVIDENCE ADDED' : esc(STATUS_NAMES[row.status] || 'Not started')}</span></div>`).join('')}</div></section>
    </div>
    <div class="panel section-spacer"><div class="panel-head"><h2>Projects that demonstrate these skills</h2><a class="quiet-link" href="#projects">All projects <span aria-hidden="true">↗</span></a></div><div class="project-grid">${related.map((project) => projectCard(project, progress)).join('')}</div></div>
  </div>`);
}

export function readinessPage() {
  const progress = store.getProgress();
  const cards = careers
    .map((career) => {
      const result = roleReadiness(progress, projects, career);
      const gaps = result.rows.filter((row) => !(row.status === 'demonstrated' && row.evidenced));
      return `<article class="career-card readiness-card"><div class="eyebrow">ESTIMATE · NOT A GUARANTEE</div><h2>${esc(career.title)}</h2>
        <div class="readiness-line"><strong>${result.percent}%</strong><span>${result.ready}/${result.total} requirements supported</span></div>${readinessBar(result.percent, `${career.title} readiness`)}
        <h3>Next areas to strengthen</h3>
        <div class="gap-list">${gaps.slice(0, 5).map((row) => `<a class="tech-chip" href="${techHref(row.name)}">${esc(row.name)} · ${row.status === 'demonstrated' ? 'add evidence' : esc(STATUS_NAMES[row.status] || 'Not started')} <span aria-hidden="true">↗</span></a>`).join('') || '<p>All listed requirements have evidence. Continue reviewing role expectations and practising interviews.</p>'}</div>
        <a class="quiet-link" href="${careerHref(career.id)}">Review full path <span aria-hidden="true">↗</span></a></article>`;
    })
    .join('');
  return frame(`<div class="content">
    ${pageHeader('EVIDENCE-BASED PLANNING', 'Role readiness, with context.', 'These estimates only count a demonstrated skill when you have attached evidence or completed a mapped project with a link.')}
    <div class="career-grid">${cards}</div>
    <div class="privacy-note">This prototype uses a small, curated set of illustrative role requirements. It does not analyze live vacancies and cannot determine employability.</div>
  </div>`);
}
