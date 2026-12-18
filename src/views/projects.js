// Project briefs and the innovation explorer.
import { careers, innovationIdeas, projects } from '../data.js';
import { careerHref, esc, externalLink, projectHref, techHref } from '../lib/html.js';
import { PROJECT_STATUS_NAMES } from '../lib/progress.js';
import * as store from '../store.js';
import { frame, pageHeader, storageLabel, targetCareer } from './layout.js';

export function projectCard(project, progress = store.getProgress()) {
  const status = progress.projects[project.id]?.status || 'not_started';
  return `<article class="project-card"><div class="eyebrow">${esc(project.level)} PROJECT</div><h3>${esc(project.title)}</h3><p>${esc(project.problem)}</p>
    <div class="tech-chips">${project.technologies.slice(0, 4).map((name) => `<a class="tech-chip" href="${techHref(name)}">${esc(name)}</a>`).join('')}</div>
    <div class="project-card-foot"><span class="tag">${esc(PROJECT_STATUS_NAMES[status] || status).toUpperCase()}</span><a class="quiet-link" href="${projectHref(project.id)}">View project <span aria-hidden="true">↗</span></a></div></article>`;
}

export function projectsPage() {
  const progress = store.getProgress();
  const sections = ['Foundation', 'Intermediate', 'Advanced']
    .map((level) => {
      const items = projects.filter((project) => project.level === level);
      return `<section class="project-section"><div class="panel-head"><h2>${level} projects</h2><span class="stat-label">${items.length} project briefs</span></div><div class="project-grid">${items.map((project) => projectCard(project, progress)).join('')}</div></section>`;
    })
    .join('');
  return frame(`<div class="content">
    ${pageHeader('PROJECT AND SKILL MAPPING', 'Build evidence, not just a checklist.', 'Curated project briefs connect technologies to skills and career paths. Build and host the work wherever you choose.')}
    ${sections}
    <div class="privacy-note">Project links and reflections: ${storageLabel().toLowerCase()}. The projects themselves are built and hosted by you.</div>
  </div>`);
}

export function projectPage(projectId) {
  const project = projects.find((item) => item.id === projectId);
  if (!project) return projectsPage();
  const record = store.getProgress().projects[project.id] || { status: 'planned', repository: '', deployment: '', reflection: '' };
  const relatedCareers = careers.filter((career) => project.careers.includes(career.id));
  const option = (value, label) => `<option value="${value}" ${record.status === value ? 'selected' : ''}>${label}</option>`;
  return frame(`<div class="content"><a class="back-link" href="#projects">← All projects</a>
    <div class="tech-hero"><div class="eyebrow">${esc(project.level)} PROJECT BRIEF</div><h1>${esc(project.title)}</h1><p>${esc(project.problem)}</p>
      <div class="tech-meta"><span>${project.prerequisites.length} PREREQUISITES</span><span>PORTFOLIO FRIENDLY</span><span>EXTERNAL BUILD</span></div></div>
    <div class="tech-sections">
      <section class="tech-info"><h2>Expected outcome</h2><p>${esc(project.outcome)}</p>
        <h2 class="section-spacer">Prerequisites</h2><div class="tech-chips">${project.prerequisites.map((name) => `<a class="tech-chip" href="${techHref(name)}">${esc(name)} <span aria-hidden="true">↗</span></a>`).join('')}</div></section>
      <section class="tech-info"><h2>Skills and technologies</h2><div class="tech-chips">${project.skills.map((name) => `<a class="tech-chip" href="${techHref(name)}">${esc(name)}</a>`).join('')}</div>
        <h2 class="section-spacer">Career relevance</h2><div class="tech-chips">${relatedCareers.map((career) => `<a class="tech-chip" href="${careerHref(career.id)}">${esc(career.title)}</a>`).join('')}</div></section>
      <section class="tech-info span-all"><h2>Suggested references</h2>${project.resources.map((resource) => `<div class="lesson-row">${externalLink(resource.url, resource.label)}<span>Official / primary reference</span></div>`).join('')}</section>
      <section class="tech-info span-all"><h2>Track project progress</h2><p>Plan the work, build it in your own environment, then attach a repository or deployment link as evidence. <span class="stat-label">${storageLabel()}.</span></p>
        <form class="record-form" data-form="project" data-project-id="${esc(project.id)}">
          <label>Status<select name="status">${option('planned', 'Planned')}${option('in_progress', 'In progress')}${option('completed', 'Completed')}</select></label>
          <label>Repository link<input name="repository" type="url" placeholder="https://github.com/…" value="${esc(record.repository || '')}"></label>
          <label>Deployment link<input name="deployment" type="url" placeholder="https://…" value="${esc(record.deployment || '')}"></label>
          <label>Reflection<textarea name="reflection" rows="3" maxlength="2000" placeholder="What did you build, troubleshoot, or learn?">${esc(record.reflection || '')}</textarea></label>
          <button class="primary-btn" type="submit">Save project record</button>
        </form></section>
    </div></div>`);
}

export function innovationPage() {
  const profile = store.getProfile() || {};
  const target = profile.targetCareer ? targetCareer(profile) : null;
  const saved = store.getProgress().savedIdeas;
  const ideas = [...innovationIdeas].sort((a, b) => Number(b.careers.includes(target?.id)) - Number(a.careers.includes(target?.id)));
  const cards = ideas
    .map((idea) => {
      const isSaved = saved.includes(idea.id);
      return `<article class="innovation-card"><div class="eyebrow">${esc(idea.theme)} · ${esc(idea.level)}</div><h2>${esc(idea.title)}</h2>
        <p><strong>Problem:</strong> ${esc(idea.problem)}</p><p>${esc(idea.explore)}</p>
        <div class="innovation-first"><b>FIRST STEP</b><p>${esc(idea.firstStep)}</p></div>
        <div class="tech-chips">${idea.technologies.map((name) => `<a class="tech-chip" href="${techHref(name)}">${esc(name)}</a>`).join('')}</div>
        <div class="project-card-foot"><span>${idea.careers.map((id) => esc(careers.find((career) => career.id === id)?.title || id)).join(' · ')}</span>
          <button class="primary-btn" data-action="${isSaved ? 'remove-idea' : 'save-idea'}" data-idea="${esc(idea.id)}" data-focus-key="idea-${esc(idea.id)}" aria-pressed="${isSaved}">${isSaved ? 'Saved ✓' : 'Save idea +'}</button></div></article>`;
    })
    .join('');
  const savedRows = saved
    .map((id) => {
      const idea = innovationIdeas.find((item) => item.id === id);
      return idea ? `<div class="requirement-row"><strong>${esc(idea.title)}</strong><span>${esc(idea.theme)}</span><button class="quiet-link" data-action="remove-idea" data-idea="${esc(id)}">Remove<span class="visually-hidden"> ${esc(idea.title)}</span></button></div>` : '';
    })
    .join('');
  return frame(`<div class="content">
    ${pageHeader('INNOVATION EXPLORER', 'Start with a problem worth solving.', 'Explore engineering challenges, check the feasibility, and shape a small prototype. These are starting points, not assigned roadmap milestones.')}
    <div class="privacy-note">Ideas are curated prompts, not AI-generated proposals. Research existing work and use public or synthetic data before connecting real services.</div>
    <div class="innovation-grid">${cards}</div>
    <div class="panel section-spacer"><div class="panel-head"><h2>Your saved explorations</h2><span class="stat-label">${saved.length} saved</span></div>
      ${savedRows || `<p class="body-copy">Save an idea to come back to it later (${storageLabel().toLowerCase()}).</p>`}</div>
  </div>`);
}
