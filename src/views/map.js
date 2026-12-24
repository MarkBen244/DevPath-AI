// The roadmap as a stitched map, plus the same curriculum as a list.
// Markup only; drawing the threads and tracing prerequisites happens in src/map.js.
import { choiceGroups, projects, stages, technologies } from '../data.js';
import { esc, mapHref, techHref } from '../lib/html.js';
import { STATUS_RANK, chosenMember, currentTech, skillStatus, stageIndexOf } from '../lib/progress.js';
import { icon, roundel, skillState, statusName, tierName, tierTag } from './patch.js';

const byName = new Map(technologies.map((tech) => [tech.name, tech]));
const groupId = (group) => `group-${group.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

/**
 * How many later technologies build on this one. The options of a pick-one choice share
 * one count, carried by the choice: any provider opens the same topics.
 */
const opens = (names) => technologies.filter((item) => item.prerequisites.some((name) => names.includes(name))).length;
const opensCount = new Map(technologies.map((tech) => [tech.name, tech.choiceGroup ? 0 : opens([tech.name])]));
for (const [group, members] of Object.entries(choiceGroups)) opensCount.set(group, opens(members));

/**
 * Element ids of a technology's prerequisites on the map. A prerequisite that is one
 * option of a pick-one choice points at the whole choice: any provider will do.
 */
const prerequisiteIds = (names) => [...new Set(names.map((name) => byName.get(name)).filter(Boolean).map((tech) => (tech.choiceGroup ? groupId(tech.choiceGroup) : `node-${tech.id}`)))];

/** Stage items with each choice group collapsed into one slot. */
function slotsOf(stage) {
  const slots = [];
  const seen = new Set();
  for (const name of stage.items) {
    const tech = byName.get(name);
    if (!tech) continue;
    if (!tech.choiceGroup) slots.push({ tech });
    else if (!seen.has(tech.choiceGroup)) {
      seen.add(tech.choiceGroup);
      slots.push({ group: tech.choiceGroup, members: choiceGroups[tech.choiceGroup].map((member) => byName.get(member)).filter(Boolean) });
    }
  }
  return slots;
}

/** Must-have progress of a stage, counting a choice group once. */
export function stageProgress(progress, stage) {
  const names = [];
  for (const slot of slotsOf(stage)) {
    if (slot.group) names.push(slot.group);
    else if (slot.tech.tier === 'core') names.push(slot.tech.name);
  }
  const done = names.filter((name) => skillStatus(progress, name) === 'demonstrated').length;
  return { done, total: names.length, percent: names.length ? Math.round((done / names.length) * 100) : 0 };
}

/** Where the learner is with a patch, in words, or '' while it is untouched. */
function stateWord(status, evidenced, isNext) {
  if (isNext) return 'Next step';
  if (evidenced) return 'Evidence added';
  return status === 'not_started' ? '' : statusName(status);
}

/**
 * A technology patch. The frame already shows the tier, so the words do not repeat it.
 * Must-haves carry the most apparatus: a condensed rim label with their state and how many
 * later topics build on them (or their topic count when none do). Good-to-haves add their
 * state once started. Optional patches carry the name only. Screen readers hear the tier
 * and state either way.
 */
function node(tech, progress, { next, tiers, side, index }) {
  const { status, evidenced } = skillState(progress, projects, tech.name);
  const isNext = next === tech.name;
  const word = stateWord(status, evidenced, isNext);
  let detail = '';
  if (tech.tier === 'core') {
    const count = opensCount.get(tech.name);
    const measure = count ? `Opens ${count}` : `${tech.topics.length} topics`;
    detail = `<span class="node-rim">${word ? `${esc(word)} · ` : ''}${measure}</span>`;
  } else if (tech.tier === 'recommended' && word) {
    detail = `<span class="node-meta">${esc(word)}</span>`;
  }
  const spoken = [tierName(tech.tier)];
  if (!word) spoken.push(statusName('not_started'));
  else if (tech.tier === 'optional') spoken.push(word);
  return `<li class="node tier-${tech.tier} status-${esc(status)} ${isNext ? 'is-next' : ''}" id="node-${tech.id}" data-pre="${esc(prerequisiteIds(tech.prerequisites).join(' '))}" data-status="${esc(status)}" ${side ? `data-side="${side}"` : ''} style="--n:${index}" ${tiers.includes(tech.tier) ? '' : 'hidden'}>
    <a class="node-link" href="${techHref(tech.name)}">${roundel(status, { size: 26, evidenced })}<span class="node-text"><span class="node-name">${esc(tech.name)}</span><span class="visually-hidden">, ${esc(spoken.join(', '))}</span>${detail}</span></a>
  </li>`;
}

/**
 * A pick-one choice as a fork in the thread: one branch leaves the spine at a knot and
 * splits to each option. src/map.js draws the branches from the knot.
 */
function groupSlot(slot, progress, { next, tiers, side, index }) {
  const chosen = chosenMember(progress, slot.group);
  const status = skillStatus(progress, slot.group);
  const isNext = next === slot.group;
  const pre = prerequisiteIds(slot.members.flatMap((tech) => tech.prerequisites));
  const members = slot.members.map((tech, i) => node(tech, progress, { next: null, tiers, side: null, index: index + i + 1 })).join('');
  const count = opensCount.get(slot.group);
  const note = `${chosen ? `Chosen: ${chosen}` : isNext ? 'Next step · pick one' : 'Pick one'}${count ? ` · Opens ${count}` : ''}`;
  return `<li class="node-group status-${esc(status)} ${isNext ? 'is-next' : ''}" id="${groupId(slot.group)}" data-pre="${esc(pre.join(' '))}" data-status="${esc(status)}" data-side="${side}" style="--n:${index}" ${tiers.includes('core') ? '' : 'hidden'}>
    <div class="group-head"><span class="group-knot" aria-hidden="true"></span><a href="${techHref(slot.group)}">${esc(slot.group)}</a><span class="group-note">${esc(note)}</span></div>
    <ul class="group-members" aria-label="${esc(slot.group)}: pick one">${members}</ul>
  </li>`;
}

function hubMark(index, stats, isCurrent) {
  const complete = stats.total > 0 && stats.done === stats.total;
  return `<span class="hub-mark ${complete ? 'complete' : ''} ${isCurrent ? 'current' : ''}" aria-hidden="true">
    <svg viewBox="0 0 48 48" width="48" height="48" focusable="false"><circle class="h-base" cx="24" cy="24" r="20"/>${complete ? '<circle class="h-fill" cx="24" cy="24" r="20"/>' : ''}${stats.done && !complete ? `<circle class="h-stitch" cx="24" cy="24" r="20" pathLength="100" stroke-dasharray="${stats.percent} 100" transform="rotate(-90 24 24)"/>` : ''}</svg>
    <span class="hub-num">${String(index + 1).padStart(2, '0')}</span>
  </span>`;
}

/**
 * The stitched map: an ordered list of stages, each a list of technology patches.
 * `only` limits it to some stage indexes (used by the landing page preview).
 */
export function roadmapMap(progress, tiers, { only = null, label = 'Roadmap stages' } = {}) {
  const next = currentTech(progress, technologies);
  const currentStage = stageIndexOf(stages, next);
  const stageItems = stages
    .map((stage, index) => {
      if (only && !only.includes(index)) return '';
      const stats = stageProgress(progress, stage);
      const isCurrent = index === currentStage;
      const slots = slotsOf(stage)
        .map((slot, i) => {
          const side = i % 2 === 0 ? 'left' : 'right';
          const options = { next, tiers, side, index: i };
          return slot.group ? groupSlot(slot, progress, options) : node(slot.tech, progress, options);
        })
        .join('');
      return `<li class="stage ${isCurrent ? 'is-current' : ''}" id="stage-${index + 1}" aria-labelledby="stage-title-${index}">
        <div class="hub">${hubMark(index, stats, isCurrent)}<div class="hub-text"><h2 id="stage-title-${index}" tabindex="-1">${esc(stage.name)}</h2><p>${stats.total ? `${stats.done} of ${stats.total} must-haves demonstrated` : 'Good-to-have and optional topics'}${isCurrent ? ' · <strong>you are here</strong>' : ''}</p></div></div>
        <ul class="stage-nodes" aria-label="${esc(stage.name)}">${slots}</ul>
      </li>`;
    })
    .join('');
  return `<div class="map-wrap"><svg class="map-threads" aria-hidden="true" focusable="false"></svg><p class="visually-hidden" id="map-keys">Arrow keys move between technologies; Home and End jump to the first and last.</p><ol class="map" aria-label="${esc(label)}" aria-describedby="map-keys">${stageItems}</ol></div>`;
}

/**
 * The whole route at once: every stage hub in a short run of thread, with its stitch
 * progress. Each link jumps along the map (src/main.js handles the click in place).
 */
export function routeIndex(progress) {
  const next = currentTech(progress, technologies);
  const currentStage = stageIndexOf(stages, next);
  const items = stages
    .map((stage, index) => {
      const stats = stageProgress(progress, stage);
      const isCurrent = index === currentStage;
      const spoken = `${stats.total ? `, ${stats.done} of ${stats.total} must-haves demonstrated` : ', good-to-have and optional topics'}${isCurrent ? ', you are here' : ''}`;
      return `<li class="${isCurrent ? 'is-current' : ''}" data-index-stage="${index}"><a href="${mapHref(`stage-${index + 1}`)}" data-action="jump-stage" data-stage="stage-${index + 1}" title="${esc(stage.name)}">
        ${hubMark(index, stats, isCurrent)}<span class="ri-text"><span class="ri-name">${esc(stage.name)}</span><span class="ri-count" aria-hidden="true">${stats.total ? `${stats.done}/${stats.total}` : 'Extras'}</span><span class="visually-hidden">${esc(spoken)}</span></span>
      </a></li>`;
    })
    .join('');
  return `<nav class="route-index" aria-label="Stages"><ol>${items}</ol></nav>`;
}

/** The same curriculum as a table, one group of rows per stage. */
export function roadmapList(progress, tiers, { showMapLinks = true } = {}) {
  const next = currentTech(progress, technologies);
  const groups = stages
    .map((stage, index) => {
      const rows = stage.items
        .map((name) => byName.get(name))
        .filter((tech) => tech && tiers.includes(tech.tier))
        .map((tech) => {
          const { status, evidenced } = skillState(progress, projects, tech.name);
          const isNext = next === tech.name || next === tech.choiceGroup;
          return `<tr class="${isNext ? 'is-next' : ''}">
            <th scope="row"><a class="list-tech" href="${techHref(tech.name)}">${roundel(status, { size: 22, evidenced })}<span>${esc(tech.name)}</span></a></th>
            <td>${tierTag(tech.tier, tech.choiceGroup)}</td>
            <td><span class="status-text status-${esc(status)}">${isNext ? 'Next step' : esc(statusName(status))}</span></td>
            <td>${evidenced ? `<span class="evidence-yes">${icon('check', 16)}Evidence</span>` : '<span class="evidence-no">None yet</span>'}</td>
            ${showMapLinks ? `<td class="list-map"><a class="icon-btn" href="${mapHref(tech.id)}" aria-label="Show ${esc(tech.name)} on the map" title="Show on the map">${icon('locate', 16)}</a></td>` : ''}
          </tr>`;
        })
        .join('');
      if (!rows) return '';
      const stats = stageProgress(progress, stage);
      return `<tbody><tr class="list-stage"><th colspan="${showMapLinks ? 5 : 4}" scope="colgroup"><span class="list-stage-num">${String(index + 1).padStart(2, '0')}</span>${esc(stage.name)}<span class="list-stage-meta">${stats.total ? `${stats.done} of ${stats.total} must-haves demonstrated` : 'No must-haves'}</span></th></tr>${rows}</tbody>`;
    })
    .join('');
  return `<div class="table-wrap"><table class="tech-table">
    <caption class="visually-hidden">Technologies by stage with tier, status and evidence</caption>
    <thead><tr><th scope="col">Technology</th><th scope="col">Tier</th><th scope="col">Status</th><th scope="col">Evidence</th>${showMapLinks ? '<th scope="col"><span class="visually-hidden">Map</span></th>' : ''}</tr></thead>
    ${groups || `<tbody><tr><td colspan="5" class="empty-cell">No technologies match these filters. Turn a tier back on to see them.</td></tr></tbody>`}
  </table></div>`;
}

/** What the stitching and frames mean, folded away until asked for. */
export function mapLegend() {
  const states = ['not_started', 'learning', 'practising', 'demonstrated']
    .map((status) => `<li>${roundel(status, { size: 20 })}${esc(statusName(status))}</li>`)
    .join('');
  const frames = [
    ['core', 'Must have'],
    ['recommended', 'Good to have'],
    ['optional', 'Optional'],
  ]
    .map(([tier, label]) => `<li><span class="frame-sample tier-${tier}" aria-hidden="true"></span>${label}</li>`)
    .join('');
  return `<details class="legend"><summary>What the patches mean</summary>
    <ul class="legend-row">${states}<li>${roundel('demonstrated', { size: 20, evidenced: true })}With evidence</li></ul>
    <ul class="legend-row">${frames}</ul>
    <p class="legend-note">On a must-have, “Opens 4” means four later topics build on it.</p>
  </details>`;
}

/** Tier filter and Map/List switch. */
export function mapToolbar(view, tiers, { showView = true } = {}) {
  const tierButton = (tier, label) =>
    `<button type="button" class="filter-chip" data-action="toggle-tier" data-tier="${tier}" aria-pressed="${tiers.includes(tier)}" data-focus-key="tier-${tier}"><span class="frame-sample tier-${tier}" aria-hidden="true"></span>${label}${icon('check', 14)}</button>`;
  const viewSwitch = `<div class="segmented" role="group" aria-label="View">
      <button type="button" data-action="map-view" data-view="map" aria-pressed="${view === 'map'}" data-focus-key="view-map">${icon('roadmap', 16)}Map</button>
      <button type="button" data-action="map-view" data-view="list" aria-pressed="${view === 'list'}" data-focus-key="view-list">${icon('list', 16)}List</button>
    </div>`;
  return `<div class="map-toolbar">
    ${showView ? viewSwitch : ''}
    <div class="filter-group" role="group" aria-label="Show tiers">${tierButton('core', 'Must have')}${tierButton('recommended', 'Good to have')}${tierButton('optional', 'Optional')}</div>
  </div>`;
}

/** Counts used in headers and the dashboard. */
export function curriculumStats(progress) {
  const core = technologies.filter((tech) => tech.tier === 'core');
  const coreNames = [...new Set(core.map((tech) => tech.choiceGroup || tech.name))];
  const coreDone = coreNames.filter((name) => skillStatus(progress, name) === 'demonstrated').length;
  const started = technologies.filter((tech) => STATUS_RANK[skillStatus(progress, tech.name)] > 0).length;
  return { total: technologies.length, coreTotal: coreNames.length, coreDone, started, stages: stages.length };
}
