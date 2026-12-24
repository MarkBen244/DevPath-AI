// Project briefs and the innovation explorer.
import { careers, innovationIdeas, projects } from '../data.js';
import { careerHref, esc, externalLink, pageHref, projectHref, techHref } from '../lib/html.js';
import { PROJECT_STATUS_NAMES } from '../lib/progress.js';
import * as store from '../store.js';
import { backLink, frame, pageHeader, storageLabel, targetCareer } from './layout.js';
import { icon, skillRoundel } from './patch.js';

const chip = (progress, name) => `<a class="skill-chip" href="${techHref(name)}">${skillRoundel(progress, projects, name, { size: 18 })}${esc(name)}</a>`;

export function projectCard(project, progress = store.getProgress()) {
  const status = progress.projects[project.id]?.status || 'not_started';
  return `<article class="panel project-card">
    <h3><a href="${projectHref(project.id)}">${esc(project.title)}</a></h3>
    <p>${esc(project.problem)}</p>
    <div class="chip-row">${project.technologies.slice(0, 4).map((name) => chip(progress, name)).join('')}</div>
    <div class="card-foot"><span class="project-status status-${esc(status)}"><span class="project-level">${esc(project.level)}</span> · ${esc(PROJECT_STATUS_NAMES[status] || status)}</span><a class="quiet-link" href="${projectHref(project.id)}">View brief${icon('arrow', 16)}</a></div>
  </article>`;
}

export function projectsPage() {
  const progress = store.getProgress();
  const sections = ['Foundation', 'Intermediate', 'Advanced']
    .map((level) => {
      const items = projects.filter((project) => project.level === level);
      return `<section class="section-block" aria-labelledby="level-${level}"><div class="panel-head"><h2 id="level-${level}">${level}</h2><span class="panel-note">${items.length} briefs</span></div><div class="project-grid">${items.map((project) => projectCard(project, progress)).join('')}</div></section>`;
    })
    .join('');
  return frame(`<div class="content">
    ${pageHeader('Projects', 'Briefs that turn skills into evidence. Build them wherever you like, then link the repository or deployment here.')}
    ${sections}
    <p class="fine-print">Project links and reflections: ${storageLabel().toLowerCase()}. The projects themselves are built and hosted by you.</p>
  </div>`);
}

export function projectPage(projectId) {
  const project = projects.find((item) => item.id === projectId);
  if (!project) return projectsPage();
  const progress = store.getProgress();
  const record = progress.projects[project.id] || { status: 'planned', repository: '', deployment: '', reflection: '' };
  const relatedCareers = careers.filter((career) => project.careers.includes(career.id));
  const option = (value, label) => `<option value="${value}" ${record.status === value ? 'selected' : ''}>${label}</option>`;
  return frame(`<div class="content">${backLink(pageHref('projects'), 'All projects')}
    ${pageHeader(esc(project.title), esc(project.problem), `<span class="tier-tag tier-core">${esc(project.level)}</span>`)}
    <div class="tech-layout">
      <div class="tech-main">
        <section class="tech-section"><h2>Expected outcome</h2><p>${esc(project.outcome)}</p></section>
        <section class="tech-section"><h2>Before you start</h2><div class="chip-row">${project.prerequisites.map((name) => chip(progress, name)).join('')}</div></section>
        <section class="tech-section"><h2>Skills it proves</h2><div class="chip-row">${project.skills.map((name) => chip(progress, name)).join('')}</div>
          <p class="fine-print">Completing the project with a repository or deployment link counts as evidence for each of these skills.</p></section>
        <section class="tech-section"><h2>Roles it supports</h2><div class="chip-row">${relatedCareers.map((career) => `<a class="skill-chip" href="${careerHref(career.id)}">${icon('careers', 16)}${esc(career.title)}</a>`).join('')}</div></section>
        <section class="tech-section"><h2>References</h2><ul class="ref-list">${project.resources.map((resource) => `<li>${externalLink(resource.url, resource.label)}</li>`).join('')}</ul></section>
      </div>
      <aside class="tech-aside" aria-labelledby="track-title"><div class="panel record-panel"><h2 id="track-title">Track this project</h2>
        <form class="record-form" data-form="project" data-project-id="${esc(project.id)}">
          <label>Status<select name="status">${option('planned', 'Planned')}${option('in_progress', 'In progress')}${option('completed', 'Completed')}</select></label>
          <label>Repository link<input name="repository" type="url" inputmode="url" placeholder="https://github.com/…" value="${esc(record.repository || '')}"></label>
          <label>Deployment link<input name="deployment" type="url" inputmode="url" placeholder="https://…" value="${esc(record.deployment || '')}"></label>
          <label>Reflection<textarea name="reflection" rows="3" maxlength="2000" placeholder="What did you build, troubleshoot or learn?">${esc(record.reflection || '')}</textarea></label>
          <button class="primary-btn" type="submit">Save project record</button>
          <p class="fine-print">${storageLabel()}.</p>
        </form></div></aside>
    </div>
  </div>`);
}

export function innovationPage() {
  const profile = store.getProfile() || {};
  const target = profile.targetCareer ? targetCareer(profile) : null;
  const progress = store.getProgress();
  const saved = progress.savedIdeas;
  const ideas = [...innovationIdeas].sort((a, b) => Number(b.careers.includes(target?.id)) - Number(a.careers.includes(target?.id)));
  const cards = ideas
    .map((idea) => {
      const isSaved = saved.includes(idea.id);
      return `<article class="panel idea-card">
        <h2>${esc(idea.title)}</h2>
        <p class="card-meta">${esc(idea.theme)} · ${esc(idea.level)}</p>
        <p><strong>Problem:</strong> ${esc(idea.problem)}</p><p>${esc(idea.explore)}</p>
        <div class="first-step"><strong>First step</strong><p>${esc(idea.firstStep)}</p></div>
        <div class="chip-row">${idea.technologies.map((name) => chip(progress, name)).join('')}</div>
        <div class="card-foot"><span class="muted">${idea.careers.map((id) => esc(careers.find((career) => career.id === id)?.title || id)).join(' · ')}</span>
          <button class="${isSaved ? 'outline-btn is-on' : 'outline-btn'}" data-action="${isSaved ? 'remove-idea' : 'save-idea'}" data-idea="${esc(idea.id)}" data-focus-key="idea-${esc(idea.id)}" aria-pressed="${isSaved}">${isSaved ? `${icon('check', 16)}Saved` : `${icon('plus', 16)}Save idea`}</button></div>
      </article>`;
    })
    .join('');
  const savedRows = saved
    .map((id) => {
      const idea = innovationIdeas.find((item) => item.id === id);
      return idea ? `<li class="requirement-row"><strong>${esc(idea.title)}</strong><span class="muted">${esc(idea.theme)}</span><button class="quiet-link" data-action="remove-idea" data-idea="${esc(id)}">Remove<span class="visually-hidden"> ${esc(idea.title)}</span></button></li>` : '';
    })
    .join('');
  return frame(`<div class="content">
    ${pageHeader('Innovation explorer', 'Problems worth a prototype. These are curated starting points, not roadmap milestones. Research existing work and use public or synthetic data first.')}
    <div class="idea-grid">${cards}</div>
    <section class="panel section-block" aria-labelledby="saved-title"><div class="panel-head"><h2 id="saved-title">Saved ideas</h2><span class="panel-note">${saved.length} saved</span></div>
      ${savedRows ? `<ul class="requirement-list">${savedRows}</ul>` : `<p class="muted">Save an idea to come back to it later (${storageLabel().toLowerCase()}).</p>`}</section>
  </div>`);
}
