// Overview, roadmap, technology list and technology detail pages.
import { proofFor } from '../proof.js';
import { GOAL_CHOICES, weeklyStatus } from '../lib/streak.js';
import { careers, choiceGroups, projects, stages, technologies } from '../data.js';
import { careerHref, esc, externalLink, mapHref, pageHref, projectHref, techHref } from '../lib/html.js';
import { STATUS_NAMES, chosenMember, currentTech, groupMembers, roleReadiness, skillStatus, stageIndexOf } from '../lib/progress.js';
import { state } from '../state.js';
import * as store from '../store.js';
import { backLink, frame, pageHeader, storageLabel, targetCareer } from './layout.js';
import { curriculumStats, mapLegend, mapToolbar, roadmapList, roadmapMap, routeIndex, stageProgress } from './map.js';
import { icon, readinessRing, requirementLabel, roundel, skillRoundel, skillState, statusName, tierTag } from './patch.js';

const byName = new Map(technologies.map((tech) => [tech.name, tech]));

/** A row of small patches, one per requirement: the learner's sash for a role. */
export function sashStrip(progress, names) {
  return `<ul class="sash-strip">${names
    .map((name) => {
      const { status, evidenced } = skillState(progress, projects, name);
      const label = `${requirementLabel(progress, name)}: ${evidenced ? 'demonstrated with evidence' : statusName(status).toLowerCase()}`;
      return `<li><a href="${techHref(name)}" aria-label="${esc(label)}" title="${esc(label)}">${roundel(status, { size: 24, evidenced })}</a></li>`;
    })
    .join('')}</ul>`;
}

/** Stitch bar: a stage's must-have progress as a run of thread. */
const stitchBar = (percent, label) =>
  `<span class="stitch-bar" role="img" aria-label="${esc(label)}"><span style="--p:${percent}%"></span></span>`;

/** The weekly goal: off until the learner picks one; a streak that a paused week doesn't break. */
function weekPanel(progress, profile) {
  const goal = GOAL_CHOICES.includes(profile.weeklyGoal) ? profile.weeklyGoal : 0;
  const choices = (current) =>
    GOAL_CHOICES.map((n) => `<button type="button" aria-pressed="${n === current}" data-action="set-goal" data-goal="${n}" data-focus-key="goal-${n}">${n}</button>`).join('');
  const stepNote = 'A step is moving a skill up a level, adding evidence, or moving a project forward.';
  if (!goal) {
    return `<section class="panel week-panel" aria-labelledby="week-title">
      <div class="week-text"><h2 id="week-title">A weekly goal</h2><p class="muted">Steady weeks beat long weekends. ${stepNote}</p></div>
      <div class="week-set"><span id="goal-label">Steps a week</span><div class="segmented" role="group" aria-labelledby="goal-label">${choices(0)}</div></div>
    </section>`;
  }
  const week = weeklyStatus(progress, goal);
  const shown = Math.min(week.steps, goal);
  const line = week.paused
    ? 'This week is paused. Your streak is safe.'
    : week.met
      ? `Goal met this week${week.steps > goal ? ` with ${week.steps} steps` : ''}.`
      : `${goal - week.steps} more ${goal - week.steps === 1 ? 'step' : 'steps'} to meet this week’s goal.`;
  const streak = week.streak ? `<strong>${week.streak}-week</strong> streak` : 'No streak yet';
  return `<section class="panel week-panel" aria-labelledby="week-title">
    <div class="week-text"><h2 id="week-title">This week</h2><p><strong>${week.steps} of ${goal}</strong> steps. ${line}</p></div>
    <div class="week-meter">${stitchBar(Math.round((shown / goal) * 100), `${week.steps} of ${goal} steps this week`)}<span class="week-streak">${streak}</span></div>
    <details class="week-more" data-keep="week"${state.openDetails.has('week') ? ' open' : ''}><summary>Goal settings</summary>
      <div class="week-set"><span id="goal-label">Steps a week</span><div class="segmented" role="group" aria-labelledby="goal-label">${choices(goal)}</div></div>
      <p class="muted">${stepNote}</p>
      <div class="button-row"><button type="button" class="outline-btn" data-action="pause-week" data-paused="${week.paused ? 'false' : 'true'}">${week.paused ? 'Resume this week' : 'Pause this week'}</button><button type="button" class="text-btn" data-action="set-goal" data-goal="0">Turn the goal off</button></div>
    </details>
  </section>`;
}

function nextStepCard(progress, next) {
  const group = groupMembers(next);
  const tech = byName.get(next);
  const stageIndex = stageIndexOf(stages, next);
  const status = skillStatus(progress, next);
  const summary = group ? `Pick one of ${group.join(', ')} and go deep on it.` : tech ? `${tech.summary}.` : '';
  const why = group
    ? 'Cloud and DevOps roles expect one provider. The ideas carry over to the others.'
    : tech?.rationale || '';
  const focusId = group ? byName.get(group[0])?.id : tech?.id;
  return `<section class="panel next-panel" aria-labelledby="next-title">
    <div class="next-mark">${roundel(status, { size: 56 })}</div>
    <div class="next-body">
      <h2 id="next-title"><span class="next-label">Next step:</span> ${esc(next)}</h2>
      <p class="next-stage">Stage ${stageIndex + 1} · ${esc(stages[stageIndex].name)}</p>
      <p class="next-summary">${esc(summary)}</p>
      <p class="next-why">${esc(why)}</p>
      <div class="button-row">
        <a class="primary-btn" href="${techHref(next)}">Open ${esc(next)}${icon('arrow', 16)}</a>
        ${focusId ? `<a class="outline-btn" href="${mapHref(focusId)}">${icon('locate', 16)}Show on the map</a>` : ''}
      </div>
    </div>
  </section>`;
}

export function dashboard() {
  const profile = store.getProfile() || {};
  const progress = store.getProgress();
  const name = profile.name || 'Learner';
  const stats = curriculumStats(progress);
  const next = currentTech(progress, technologies);
  const stageIndex = stageIndexOf(stages, next);
  const career = targetCareer(profile);
  const readiness = roleReadiness(progress, projects, career);
  const earned = technologies.filter((tech) => skillStatus(progress, tech.name) === 'demonstrated');

  const stageRows = stages
    .map((stage, index) => {
      const result = stageProgress(progress, stage);
      const current = index === stageIndex;
      return `<li class="stage-row ${current ? 'current' : ''}"><a href="${mapHref(`stage-${index + 1}`)}">
        <span class="stage-row-num">${String(index + 1).padStart(2, '0')}</span>
        <span class="stage-row-name">${esc(stage.name)}${current ? '<span class="here-tag">You are here</span>' : ''}</span>
        ${result.total ? stitchBar(result.percent, `${result.done} of ${result.total} must-haves demonstrated`) : '<span class="stage-row-extra">Extras only</span>'}
        <span class="stage-row-count">${result.total ? `${result.done}/${result.total}` : ''}</span></a></li>`;
    })
    .join('');

  // The mini sash: earned patches sewn in a row on twill, like the real thing.
  const sash = earned.length
    ? `<ul class="mini-sash">${earned
        .map((tech) => {
          const { evidenced } = skillState(progress, projects, tech.name);
          return `<li><a href="${techHref(tech.name)}">${roundel('demonstrated', { size: 40, evidenced })}<span class="mini-sash-name">${esc(tech.name)}</span>${evidenced ? '<span class="visually-hidden">, with evidence</span>' : ''}</a></li>`;
        })
        .join('')}</ul>`
    : `<div class="empty-state">${roundel('not_started', { size: 40 })}<div><strong>Your first patch is waiting.</strong><p>A patch is stitched here when you mark a skill Demonstrated. Attach a link to a repository or deployment and it counts toward role readiness too.</p><a class="quiet-link" href="${techHref(next)}">Start with ${esc(next)}${icon('arrow', 16)}</a></div></div>`;

  return frame(`<div class="content">
    ${pageHeader(`Hello, ${esc(name.split(' ')[0])}.`, `You have demonstrated <strong data-count="${stats.coreDone}">${stats.coreDone}</strong> of ${stats.coreTotal} must-have skills. Stage ${stageIndex + 1} of ${stats.stages}: ${esc(stages[stageIndex].name)}.`)}
    <div class="dash-top">
      ${nextStepCard(progress, next)}
      <section class="panel role-panel" aria-labelledby="role-title">
        <div class="panel-head"><h2 id="role-title">${esc(career.title)}</h2><a class="quiet-link" href="${careerHref(career.id)}">Review path${icon('arrow', 16)}</a></div>
        <div class="ready-row">${readinessRing(readiness.ready, readiness.total, { size: 72 })}<p><strong data-count="${readiness.ready}">${readiness.ready}</strong> of ${readiness.total} requirements backed by evidence. ${profile.targetCareer ? 'Your target role.' : 'Showing DevOps Engineer; choose a target on any career path.'}</p></div>
        ${sashStrip(progress, career.requirements)}
        <p class="fine-print">Readiness only counts a skill when evidence is attached.</p>
      </section>
    </div>
    ${weekPanel(progress, profile)}
    <div class="dash-grid">
      <section class="panel" aria-labelledby="stages-title">
        <div class="panel-head"><h2 id="stages-title">Stages</h2><a class="quiet-link" href="${pageHref('roadmap')}">Open the map${icon('arrow', 16)}</a></div>
        <ol class="stage-rows">${stageRows}</ol>
      </section>
      <section class="panel earned-panel" aria-labelledby="sash-title">
        <div class="panel-head"><h2 id="sash-title">Earned patches</h2><span class="panel-note">${earned.length} of ${stats.total}</span></div>
        ${sash}
      </section>
    </div>
  </div>`);
}

export function roadmap() {
  const progress = store.getProgress();
  const profile = store.getProfile() || {};
  const stats = curriculumStats(progress);
  const next = currentTech(progress, technologies);
  const career = targetCareer(profile);
  const readiness = roleReadiness(progress, projects, career);
  const view = state.mapView === 'list' ? 'list' : 'map';
  // Header row: title on the left; readiness for the target role, Continue and the view controls on the right.
  return frame(`<div class="content content-wide">
    <div class="page-head road-head">
      <div class="page-head-text"><h1>DevOps roadmap</h1><p class="lede">${stats.total} technologies in ${stats.stages} stages, must-haves first.</p></div>
      <div class="road-head-aside">
        <div class="road-head-row">
          <a class="head-ready" href="${careerHref(career.id)}">${readinessRing(readiness.ready, readiness.total, { size: 40 })}<span><strong>${esc(career.title)}</strong><span><span data-count="${readiness.ready}">${readiness.ready}</span> of ${readiness.total} backed by evidence</span></span></a>
          <a class="primary-btn" href="${techHref(next)}">Continue with ${esc(next)}${icon('arrow', 16)}</a>
        </div>
        ${mapToolbar(view, state.mapTiers)}
      </div>
    </div>
    <div class="map-notes">${mapLegend()}<p class="map-hint">${view === 'map' ? 'Hover or focus a patch to trace what it builds on.' : 'Use the locate button to jump to a technology on the map.'}</p></div>
    ${view === 'map' ? `<div class="roadmap-body">${routeIndex(progress)}<div class="roadmap-main">${roadmapMap(progress, state.mapTiers)}</div></div>` : roadmapList(progress, state.mapTiers)}
  </div>`);
}

export function technologiesPage() {
  const progress = store.getProgress();
  const stats = curriculumStats(progress);
  return frame(`<div class="content content-wide">
    ${pageHeader('Technologies', `All ${stats.total} topics on the roadmap with their tier, your status and the evidence you have attached. Cloud providers are a pick-one choice: learn one well.`)}
    <div class="map-controls">${mapToolbar('list', state.mapTiers, { showView: false })}</div>
    ${roadmapList(progress, state.mapTiers)}
  </div>`);
}

const STATUS_HINTS = {
  exploring: 'Reading about it',
  learning: 'Following tutorials and docs',
  practising: 'Using it in small builds',
  demonstrated: 'Can show working proof',
};

/**
 * The record form. The option icons stay still; the patch beside Save shows what is
 * recorded, and it is the one that plays the earn when a save makes the skill Demonstrated,
 * because that is where the learner is looking.
 */
function recordForm(tech, skill, { status, evidenced, earned = null }) {
  const current = skill.status || 'exploring';
  const options = Object.entries(STATUS_HINTS)
    .map(
      ([key, hint]) => `<label class="stitch-option">
        <input type="radio" name="status" value="${key}" ${current === key ? 'checked' : ''}>
        <span class="stitch-option-body">${roundel(key, { size: 24 })}<span><strong>${STATUS_NAMES[key]}</strong><small>${hint}</small></span></span>
      </label>`,
    )
    .join('');
  const recorded = roundel(status, { size: 36, evidenced, className: earned ? 'just-earned' : '', from: earned?.from });
  return `<form class="record-form" data-form="skill" data-name="${esc(tech.name)}">
    <fieldset class="stitch-options"><legend>Where are you with ${esc(tech.name)}?</legend>${options}</fieldset>
    <label><span class="label-text">Evidence link <span class="field-hint">(repository, deployment or assessment)</span></span><input name="evidence" type="url" inputmode="url" placeholder="https://…" value="${esc(skill.evidence || '')}"></label>
    <label><span class="label-text">Reflection <span class="field-hint">(optional)</span></span><textarea name="notes" rows="3" maxlength="2000" placeholder="What can you now explain or do on your own?">${esc(skill.notes || '')}</textarea></label>
    <div class="record-save">
      <button class="primary-btn" type="submit">Save progress</button>
      <p class="record-status">${recorded}<span>Recorded: <strong>${esc(statusName(status))}</strong>${evidenced ? ' with evidence' : ''}</span></p>
    </div>
    ${earned && evidenced ? `<p class="earned-share" role="status"><strong>${esc(tech.name)} is proven.</strong> <a href="${pageHref('progress')}#share">Share your progress</a></p>` : ''}
    <p class="fine-print">${storageLabel()}. Readiness counts a skill once it is Demonstrated with an evidence link.</p>
  </form>`;
}

/** How to prove the skill: two small builds that leave public evidence, and what a reviewer checks. */
function proofSection(tech) {
  const proof = proofFor(tech.name);
  if (!proof) return '';
  return `<section class="tech-section proof-section" aria-labelledby="proof-title">
    <h2 id="proof-title">How to prove it</h2>
    <p>Build one of these and link the repository or deployment as your evidence.</p>
    <ol class="proof-list">${proof.builds.map((build) => `<li>${esc(build)}</li>`).join('')}</ol>
    <p class="proof-check"><strong>What a reviewer looks for:</strong> ${esc(proof.check)}</p>
  </section>`;
}

function chipLink(progress, name) {
  return `<a class="skill-chip" href="${techHref(name)}">${skillRoundel(progress, projects, name, { size: 18 })}${esc(name)}</a>`;
}

function choicePage(group) {
  const progress = store.getProgress();
  const chosen = chosenMember(progress, group);
  const status = skillStatus(progress, group);
  const cards = choiceGroups[group]
    .map((name) => {
      const tech = byName.get(name);
      const { status: memberStatus, evidenced } = skillState(progress, projects, name);
      return `<article class="choice-card ${chosen === name ? 'chosen' : ''}">
        <div class="choice-head">${roundel(memberStatus, { size: 36, evidenced })}<h2><a href="${techHref(name)}">${esc(name)}</a></h2>${chosen === name ? '<span class="tier-tag tier-pick">Your choice</span>' : ''}</div>
        <p>${esc(tech.summary)}. ${esc(tech.description)}</p>
        <p class="fine-print">${esc(statusName(memberStatus))}</p>
        <a class="quiet-link" href="${techHref(name)}">Open ${esc(name)}${icon('arrow', 16)}</a>
      </article>`;
    })
    .join('');
  return frame(`<div class="content">${backLink(pageHref('roadmap'), 'Roadmap')}
    <div class="tech-hero">
      <div class="tech-hero-mark">${roundel(status, { size: 64 })}</div>
      <div class="tech-hero-text">
        <h1>${esc(group)}</h1>
        <p class="tech-facts"><span class="tag-pair">${tierTag('core', group)}</span><span>Stage ${stageIndexOf(stages, group) + 1} · ${esc(stages[stageIndexOf(stages, group)].name)}</span><span>Status: <strong>${esc(statusName(status))}</strong></span></p>
        <p class="lede">Cloud and DevOps roles expect you to know one provider well. Pick the one that jobs near you ask for most. The ideas (compute, storage, networking, identity) carry over to the others, so a second provider comes quickly later.</p>
        <p class="fine-print">${chosen ? `You are furthest along with ${esc(chosen)}. Any provider counts toward role readiness.` : 'You haven’t started a provider yet. Opening one marks it as Exploring.'}</p>
      </div>
    </div>
    <div class="choice-grid">${cards}</div>
  </div>`);
}

export function technologyPage(techName) {
  if (groupMembers(techName)) return choicePage(techName);
  const tech = byName.get(techName);
  if (!tech) return frame(`<div class="content">${backLink(pageHref('roadmap'), 'Roadmap')}<h1>Topic not found</h1><div class="empty-state"><div><strong>This topic isn’t on the roadmap.</strong><p>It may have been renamed. Browse the full list instead.</p><a class="quiet-link" href="${pageHref('technologies')}">All technologies${icon('arrow', 16)}</a></div></div></div>`);
  const progress = store.getProgress();
  const skill = progress.skills[tech.name] || { status: 'exploring', evidence: '', notes: '' };
  const { status, evidenced } = skillState(progress, projects, tech.name);
  const stageIndex = stageIndexOf(stages, tech.name);
  const relatedProjects = projects.filter((project) => tech.projectIds.includes(project.id));
  const relatedCareers = careers.filter((career) => tech.careerIds.includes(career.id));
  const unlocks = technologies.filter((item) => item.prerequisites.includes(tech.name));
  const earned = state.justEarned?.name === tech.name ? state.justEarned : null;

  return frame(`<div class="content">${backLink(mapHref(tech.id), 'Back to the map')}
    <div class="tech-hero">
      <div class="tech-hero-mark">${roundel(status, { size: 64, evidenced })}</div>
      <div class="tech-hero-text">
        <h1>${esc(tech.name)}</h1>
        <p class="tech-facts"><span class="tag-pair">${tierTag(tech.tier, tech.choiceGroup)}</span><span>Stage ${stageIndex + 1} · ${esc(stages[stageIndex].name)}</span><span>Status: <strong>${esc(statusName(status))}</strong>${evidenced ? ' with evidence' : ''}</span></p>
        <p class="lede"><strong>${esc(tech.summary)}.</strong> ${esc(tech.description)}</p>
        <p class="fine-print">Aim for ${esc(tech.targetProficiency)} before you rely on it in a project.${tech.choiceGroup ? ` One of the <a href="${techHref(tech.choiceGroup)}">${esc(tech.choiceGroup.toLowerCase())}</a> options: learn one well.` : ''}</p>
      </div>
    </div>
    <div class="tech-layout">
      <div class="tech-main">
        <section class="tech-section"><h2>Why it matters</h2><p>${esc(tech.rationale)}</p></section>
        <section class="tech-section"><h2>What to learn</h2><ol class="topic-list">${tech.topics.map((topic) => `<li>${esc(topic)}</li>`).join('')}</ol></section>
        ${proofSection(tech)}
        <section class="tech-section"><h2>Builds on</h2>${tech.prerequisites.length ? `<div class="chip-row">${tech.prerequisites.map((name) => chipLink(progress, name)).join('')}</div>` : '<p class="muted">Nothing earlier on the roadmap. A good place to start.</p>'}
          ${unlocks.length ? `<h3 class="sub-head">Opens the way to</h3><div class="chip-row">${unlocks.map((item) => chipLink(progress, item.name)).join('')}</div>` : ''}</section>
        <section class="tech-section"><h2>References</h2>${tech.resources.length ? `<ul class="ref-list">${tech.resources.map((resource) => `<li>${externalLink(resource.url, resource.label)}</li>`).join('')}</ul>` : '<p class="muted">No curated reference yet. Start with the official documentation and check it matches the version you use.</p>'}</section>
        ${relatedProjects.length ? `<section class="tech-section"><h2>Bigger projects that use it</h2><ul class="ref-list">${relatedProjects.map((project) => `<li><a href="${projectHref(project.id)}">${esc(project.title)}</a><span class="muted"> · ${esc(project.level)}</span></li>`).join('')}</ul></section>` : ''}
        ${relatedCareers.length ? `<section class="tech-section"><h2>Roles that ask for it</h2><div class="chip-row">${relatedCareers.map((career) => `<a class="skill-chip" href="${careerHref(career.id)}">${icon('careers', 16)}${esc(career.title)}</a>`).join('')}</div></section>` : ''}
      </div>
      <aside class="tech-aside" aria-labelledby="record-title"><div class="panel record-panel"><h2 id="record-title">Record your progress</h2>${recordForm(tech, skill, { status, evidenced, earned })}</div></aside>
    </div>
  </div>`);
}
