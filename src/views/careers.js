// Career paths, a single career, and role readiness.
import { careers, projects } from '../data.js';
import { careerHref, esc, pageHref, techHref } from '../lib/html.js';
import { roleReadiness } from '../lib/progress.js';
import * as store from '../store.js';
import { sashStrip } from './learning.js';
import { backLink, frame, pageHeader } from './layout.js';
import { icon, readinessRing, requirementLabel, roundel, skillRoundel, statusName } from './patch.js';
import { projectCard } from './projects.js';

/** Readiness as a ring of stitches, one per requirement, with the count in words beside it. */
export const readinessLine = (result) =>
  `<div class="ready-row">${readinessRing(result.ready, result.total, { size: 48 })}<p><strong data-count="${result.ready}">${result.ready}</strong> of ${result.total} requirements backed by evidence</p></div>`;

function requirementRows(progress, result) {
  return `<ul class="requirement-list">${result.rows
    .map(
      (row) => `<li class="requirement-row"><a href="${techHref(row.name)}">${roundel(row.status, { size: 22, evidenced: row.evidenced })}<span>${esc(requirementLabel(progress, row.name))}</span></a>
      <span class="requirement-status ${row.evidenced ? 'evidenced' : ''}">${row.evidenced ? 'Evidence added' : row.status === 'demonstrated' ? 'Add evidence' : esc(statusName(row.status))}</span></li>`,
    )
    .join('')}</ul>`;
}

export function careersPage() {
  const progress = store.getProgress();
  const profile = store.getProfile() || {};
  const shared = careers.map((career) => career.requirements).reduce((a, b) => a.filter((skill) => b.includes(skill)));
  const cards = careers
    .map((career) => {
      const result = roleReadiness(progress, projects, career);
      const isTarget = profile.targetCareer === career.id;
      return `<article class="panel career-card">
        <div class="panel-head"><h2><a href="${careerHref(career.id)}">${esc(career.title)}</a></h2>${isTarget ? '<span class="tier-tag tier-pick">Your target</span>' : ''}</div>
        <p>${esc(career.summary)}</p>
        ${readinessLine(result)}
        ${sashStrip(progress, career.requirements)}
        <a class="outline-btn" href="${careerHref(career.id)}">Explore this path${icon('arrow', 16)}</a>
      </article>`;
    })
    .join('');
  return frame(`<div class="content">
    ${pageHeader('Career paths', 'Three roles that share one foundation. Compare what each asks for, then set one as your target.')}
    <section class="panel shared-panel" aria-labelledby="shared-title"><div class="panel-head"><h2 id="shared-title">Skills every path shares</h2><span class="panel-note">${shared.length} requirements</span></div>
      <div class="chip-row">${shared.map((name) => `<a class="skill-chip" href="${techHref(name)}">${skillRoundel(progress, projects, name, { size: 18 })}${esc(name)}</a>`).join('')}</div></section>
    <div class="career-grid">${cards}</div>
    <p class="fine-print">Switching your target never erases skills you have recorded. Requirements are a curated, illustrative set, not an analysis of live vacancies.</p>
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
  return frame(`<div class="content">${backLink(pageHref('careers'), 'All career paths')}
    ${pageHeader(
      esc(career.title),
      esc(career.summary),
      `<button class="${isTarget ? 'outline-btn is-on' : 'primary-btn'}" data-action="set-career" data-target-career="${esc(career.id)}" aria-pressed="${isTarget}">${isTarget ? `${icon('check', 16)}Your target path` : 'Set as my target path'}</button>`,
    )}
    <div class="dash-grid">
      <section class="panel" aria-labelledby="req-title"><div class="panel-head"><h2 id="req-title">Requirements</h2><span class="panel-note">Evidence-aware</span></div>
        ${readinessLine(result)}
        ${requirementRows(progress, result)}
        <p class="fine-print">A planning estimate from your own records, not a prediction of hiring outcomes.</p></section>
      <section class="panel" aria-labelledby="role-title"><div class="panel-head"><h2 id="role-title">What the role involves</h2></div>
        <ul class="plain-list">${career.responsibilities.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>
        <h3 class="sub-head">Where it can lead</h3><p>${esc(career.progression)}</p></section>
    </div>
    <section class="section-block" aria-labelledby="projects-title"><div class="panel-head"><h2 id="projects-title">Projects that prove these skills</h2><a class="quiet-link" href="${pageHref('projects')}">All projects${icon('arrow', 16)}</a></div>
      <div class="project-grid">${related.map((project) => projectCard(project, progress)).join('')}</div></section>
  </div>`);
}

export function readinessPage() {
  const progress = store.getProgress();
  const cards = careers
    .map((career) => {
      const result = roleReadiness(progress, projects, career);
      const gaps = result.rows.filter((row) => !(row.status === 'demonstrated' && row.evidenced));
      return `<article class="panel career-card">
        <div class="panel-head"><h2><a href="${careerHref(career.id)}">${esc(career.title)}</a></h2></div>
        ${readinessLine(result)}
        ${sashStrip(progress, career.requirements)}
        <h3 class="sub-head">Strengthen next</h3>
        ${gaps.length ? `<ul class="gap-list">${gaps
          .slice(0, 5)
          .map((row) => `<li><a href="${techHref(row.name)}">${roundel(row.status, { size: 18 })}${esc(requirementLabel(progress, row.name))}</a><span>${row.status === 'demonstrated' ? 'Add evidence' : esc(statusName(row.status))}</span></li>`)
          .join('')}</ul>` : '<p>Every listed requirement has evidence. Keep reviewing real postings and practise explaining your projects.</p>'}
      </article>`;
    })
    .join('');
  return frame(`<div class="content">
    ${pageHeader('Role readiness', 'An estimate per role. A skill only counts once it is Demonstrated with an evidence link, or covered by a finished project with a link.')}
    <div class="career-grid">${cards}</div>
    <p class="fine-print">Requirements are a curated, illustrative set. This does not analyse live vacancies and cannot predict hiring.</p>
  </div>`);
}
