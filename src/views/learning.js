// Overview, roadmap, technology list and technology detail pages.
import { careers, projects, stages, technologies } from '../data.js';
import { careerHref, esc, externalLink, projectHref, techHref } from '../lib/html.js';
import { STATUS_NAMES, STATUS_PERCENT, currentTech, isDemonstrated, isStarted, skillStatus, stageIndexOf } from '../lib/progress.js';
import * as store from '../store.js';
import { frame, pageHeader, storageLabel, targetCareer } from './layout.js';

const chipClass = (progress, name) =>
  `tech-chip ${isDemonstrated(progress, name) ? 'mastered' : isStarted(progress, name) ? 'in-progress' : ''}`;

function summary(progress) {
  const demonstrated = technologies.filter((tech) => isDemonstrated(progress, tech.name)).length;
  const started = technologies.filter((tech) => isStarted(progress, tech.name)).length;
  const startedStages = stages.filter((stage) => stage.items.some((name) => isStarted(progress, name))).length;
  return { demonstrated, started, startedStages, total: technologies.length, percent: Math.round((demonstrated / technologies.length) * 100) };
}

function skillBar(progress, name) {
  const status = skillStatus(progress, name);
  const value = STATUS_PERCENT[status];
  return `<div class="skill-row"><a class="skill-name" href="${techHref(name)}">${esc(name)}</a>
    <div class="skill-track" role="progressbar" aria-label="${esc(name)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}" aria-valuetext="${esc(STATUS_NAMES[status])}"><span style="width:${value}%"></span></div>
    <small>${status === 'not_started' ? '—' : esc(STATUS_NAMES[status]).toUpperCase()}</small></div>`;
}

export function dashboard() {
  const profile = store.getProfile() || {};
  const progress = store.getProgress();
  const name = profile.name || 'Learner';
  const stats = summary(progress);
  const next = currentTech(progress, technologies);
  const stageIndex = stageIndexOf(stages, next);
  const career = targetCareer(profile);
  const focusSkills = (profile.targetCareer ? career.requirements : stages[0].items).slice(0, 5);
  const today = new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date()).toUpperCase();

  return frame(`<div class="content">
    ${pageHeader('YOUR LEARNING SPACE', `Good to have you here, ${esc(name.split(' ')[0])}.`, 'Small steps build strong foundations. Here’s where your path stands.', `<div class="date-chip">${today}</div>`)}
    <div class="stats-row">
      <div class="stat-card"><div class="stat-label">Path completed</div><div class="stat-main"><span class="stat-value">${stats.percent}%</span><span class="stat-unit">demonstrated</span></div><div class="stat-hint">${stats.total - stats.demonstrated} technologies left to demonstrate</div></div>
      <div class="stat-card"><div class="stat-label">Technologies explored</div><div class="stat-main"><span class="stat-value">${stats.started}</span><span class="stat-unit">of ${stats.total}</span></div><div class="stat-hint">Every step counts</div></div>
      <div class="stat-card"><div class="stat-label">Learning stages</div><div class="stat-main"><span class="stat-value">${stats.startedStages}</span><span class="stat-unit">of ${stages.length} started</span></div><div class="stat-hint">Build at your own pace</div></div>
      <div class="stat-card"><div class="stat-label">Demonstrated</div><div class="stat-main"><span class="stat-value">${stats.demonstrated}</span><span class="stat-unit">technologies</span></div><div class="stat-hint">Your progress, your pace</div></div>
    </div>
    <div class="dash-grid">
      <section class="panel">
        <div class="panel-head"><h2>Your learning path</h2><a class="quiet-link" href="#roadmap">View full roadmap <span aria-hidden="true">↗</span></a></div>
        <div class="path-card">
          <div class="path-top"><div><h3>DevOps & cloud engineering</h3><p>${stages.length} connected stages · ${stats.total} technologies</p></div>
            <div class="progress-ring" style="--progress:${stats.percent}%" role="img" aria-label="${stats.percent}% demonstrated"><span aria-hidden="true">${stats.percent}%</span></div></div>
          <div class="bar-wrap" aria-hidden="true"><div class="bar-fill" style="--progress:${stats.percent}%"></div></div>
          <div class="path-foot"><span><strong>Stage ${stageIndex + 1}</strong> · ${esc(stages[stageIndex].name)}</span><span>${stats.demonstrated} / ${stats.total} demonstrated</span></div>
        </div>
        <div class="next-card"><div class="next-icon" aria-hidden="true">↗</div><div class="next-info"><small>YOUR NEXT STEP</small><strong>${esc(next)} · Start with the essentials</strong></div><a class="round-arrow" href="${techHref(next)}" aria-label="Open ${esc(next)}">→</a></div>
      </section>
      <section class="panel">
        <div class="panel-head"><h2>${profile.targetCareer ? `Core skills · ${esc(career.title)}` : 'Foundation skills'}</h2><a class="quiet-link" href="#progress">See progress</a></div>
        <div class="skill-list">${focusSkills.map((skill) => skillBar(progress, skill)).join('')}</div>
      </section>
    </div>
    <section class="panel activity-panel">
      <div class="panel-head"><h2>A good place to begin</h2><span class="stat-label">Three ways into the path</span></div>
      <div class="activity-list">
        <article class="activity"><small>01 — FOUNDATION</small><h3>Get comfortable with Linux</h3><p>Understand the environment behind much of modern cloud infrastructure.</p><a class="tag" href="${techHref('Linux')}">EXPLORE LINUX <span aria-hidden="true">↗</span></a></article>
        <article class="activity"><small>02 — COLLABORATION</small><h3>Learn how Git tracks change</h3><p>Build a foundation for collaborating, reviewing and shipping code.</p><a class="tag" href="${techHref('Git & GitHub')}">EXPLORE GIT <span aria-hidden="true">↗</span></a></article>
        <article class="activity"><small>03 — CONNECTIVITY</small><h3>Follow the flow of a request</h3><p>Networking concepts make the systems around an application easier to reason about.</p><a class="tag" href="${techHref('Networking')}">EXPLORE NETWORKING <span aria-hidden="true">↗</span></a></article>
      </div>
    </section>
  </div>`);
}

export function roadmap() {
  const progress = store.getProgress();
  const nothingDemonstrated = !technologies.some((tech) => isDemonstrated(progress, tech.name));
  const board = stages
    .map((stage, index) => {
      const done = stage.items.filter((name) => isDemonstrated(progress, name)).length;
      const complete = done === stage.items.length;
      const current = (!complete && stage.items.some((name) => isStarted(progress, name))) || (nothingDemonstrated && index === 0);
      return `<section class="roadmap-stage ${complete ? 'complete' : ''} ${current ? 'current' : ''}" aria-labelledby="stage-${index}">
        <div class="stage-dot" aria-hidden="true">${complete ? '✓' : String(index + 1).padStart(2, '0')}</div>
        <div class="stage-body"><div class="stage-top"><h3 id="stage-${index}">${esc(stage.name)}</h3><small>${done} / ${stage.items.length} DEMONSTRATED</small></div>
        <div class="tech-chips">${stage.items
          .map((name) => `<a class="${chipClass(progress, name)}" href="${techHref(name)}">${esc(name)}${isDemonstrated(progress, name) ? ' <span aria-label="demonstrated">✓</span>' : ''}</a>`)
          .join('')}</div></div></section>`;
    })
    .join('');
  return frame(`<div class="content">
    <div class="roadmap-head"><div><div class="eyebrow">YOUR LEARNING PATH</div><h1>From foundations to engineering.</h1><p>Follow the connections between skills. Take the path at your own pace.</p></div><a class="primary-btn" href="${techHref(currentTech(progress, technologies))}">Continue learning <span aria-hidden="true">↗</span></a></div>
    <div class="roadmap-layout"><div class="roadmap-board">${board}</div>
      <aside class="roadmap-aside">
        <div class="aside-card"><h2>How the path works</h2><p>Start with fundamentals, then add skills that build on them. Some topics can be learned side by side; follow your curiosity.</p>
          <ul class="legend"><li class="legend-item"><span class="legend-dot green"></span>Demonstrated</li><li class="legend-item"><span class="legend-dot lime"></span>Currently exploring</li><li class="legend-item"><span class="legend-dot"></span>Up ahead</li></ul></div>
        <div class="aside-card"><h2>Keep it sustainable</h2><p>You don’t have to rush. Pick a small goal, practise it, and return when you’re ready. Understanding builds over time.</p></div>
      </aside></div>
  </div>`);
}

export function technologiesPage() {
  const progress = store.getProgress();
  return frame(`<div class="content">
    ${pageHeader('EXPLORE THE TOOLKIT', 'Technologies, connected.', 'Reference pages connect skills to projects, careers and external resources.')}
    <div class="roadmap-board"><div class="tech-chips">${technologies
      .map((tech) => `<a class="${chipClass(progress, tech.name)}" href="${techHref(tech.name)}">${esc(tech.name)} · ${esc(STATUS_NAMES[skillStatus(progress, tech.name)])}</a>`)
      .join('')}</div></div>
  </div>`);
}

export function technologyPage(techName) {
  const tech = technologies.find((item) => item.name === techName);
  if (!tech) return frame(`<div class="content"><a class="back-link" href="#roadmap">← Back to roadmap</a><h1 class="visually-hidden">Topic not found</h1><div class="empty-state">This topic isn’t in the roadmap yet.</div></div>`);
  const progress = store.getProgress();
  const skill = progress.skills[tech.name] || { status: 'exploring', evidence: '', notes: '' };
  const relatedProjects = projects.filter((project) => tech.projectIds.includes(project.id));
  const relatedCareers = careers.filter((career) => tech.careerIds.includes(career.id));
  const statusOptions = Object.entries(STATUS_NAMES)
    .filter(([key]) => key !== 'not_started')
    .map(([key, label]) => `<option value="${key}" ${skill.status === key ? 'selected' : ''}>${label}</option>`)
    .join('');

  return frame(`<div class="content"><div class="tech-page"><a class="back-link" href="#roadmap">← Back to roadmap</a>
    <div class="tech-hero"><div class="eyebrow">${esc(tech.stage)} · TECHNOLOGY REFERENCE</div><h1>${esc(tech.name)}</h1>
      <p><strong>${esc(tech.summary)}.</strong> ${esc(tech.description)}</p>
      <div class="tech-meta"><span>TARGET: ${esc(tech.targetProficiency)}</span><span>${esc(STATUS_NAMES[skill.status] || 'Not started').toUpperCase()}</span><span>GUIDED EXTERNAL LEARNING</span></div></div>
    <div class="tech-sections">
      <section class="tech-info"><h2>Why it matters</h2><p>${esc(tech.rationale)}</p></section>
      <section class="tech-info"><h2>Essential topics</h2><ul>${tech.topics.map((topic) => `<li>${esc(topic)}</li>`).join('')}</ul>
        <p class="muted-note">Aim for <strong>${esc(tech.targetProficiency)}</strong> proficiency before relying on this skill in a project.</p></section>
      <section class="tech-info"><h2>Dependencies and connections</h2><p>Builds on these concepts:</p>
        <div class="tech-chips">${tech.prerequisites.length ? tech.prerequisites.map((name) => `<a class="tech-chip" href="${techHref(name)}">${esc(name)} <span aria-hidden="true">↗</span></a>`).join('') : '<span class="stat-label">No formal prerequisite in this roadmap.</span>'}</div></section>
      <section class="tech-info"><h2>External references</h2>${tech.resources.length ? tech.resources.map((resource) => `<div class="lesson-row">${externalLink(resource.url, resource.label)}<span>Reference</span></div>`).join('') : '<p>We haven’t curated a reference link for this topic yet. Start with the technology’s official documentation and verify that the material matches your current version.</p>'}</section>
      <section class="tech-info"><h2>Related projects</h2>${relatedProjects.length ? relatedProjects.map((project) => `<div class="lesson-row"><a href="${projectHref(project.id)}">${esc(project.title)} <span aria-hidden="true">↗</span></a><span>${esc(project.level)}</span></div>`).join('') : '<p>Project mapping for this topic is still being curated.</p>'}</section>
      <section class="tech-info"><h2>Career relevance</h2>${relatedCareers.length ? `<p>Used in these career paths:</p><div class="tech-chips">${relatedCareers.map((career) => `<a class="tech-chip" href="${careerHref(career.id)}">${esc(career.title)} <span aria-hidden="true">↗</span></a>`).join('')}</div>` : '<p>This is a useful foundation; its role-specific relevance depends on the career path you choose.</p>'}</section>
      <section class="tech-info span-all"><h2>Record your progress</h2><p>Reading about a technology is a starting point. Update the status as you practise, then attach evidence when you can demonstrate the skill. <span class="stat-label">${storageLabel()}.</span></p>
        <form class="record-form" data-form="skill" data-name="${esc(tech.name)}">
          <label>Proficiency status<select name="status">${statusOptions}</select></label>
          <label><span class="label-text">Evidence link <span class="field-hint">(repository, deployment, assessment)</span></span><input name="evidence" type="url" placeholder="https://…" value="${esc(skill.evidence || '')}"></label>
          <label><span class="label-text">Reflection <span class="field-hint">(optional)</span></span><textarea name="notes" rows="3" maxlength="2000" placeholder="What can you now explain or do independently?">${esc(skill.notes || '')}</textarea></label>
          <button class="primary-btn" type="submit">Save progress</button>
        </form></section>
    </div></div></div>`);
}
