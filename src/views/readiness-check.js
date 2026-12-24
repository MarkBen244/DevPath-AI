// The landing page's readiness check: a visitor picks a role, ticks the must-haves they already
// use, and sees the honest gap between what they know and what they can prove. Nothing is stored
// until they choose to save; then their ticks become "Practising" (self-assessed, never proven).
import { careers, projects } from '../data.js';
import { esc, techHref } from '../lib/html.js';
import { STATUS_RANK, groupMembers, normalizeProgress, roleReadiness } from '../lib/progress.js';
import { state } from '../state.js';
import { roundel } from './patch.js';

/** The check's own state, kept in memory only. */
export function demoState() {
  if (!state.demo) state.demo = { career: careers[0].id, known: [], picks: {}, justToggled: null, from: 0, started: false };
  return state.demo;
}

const careerOf = (id) => careers.find((career) => career.id === id) || careers[0];

/** The progress the visitor's ticks would save: each ticked skill (or chosen group member) as Practising. */
export function demoProgress(demo = demoState()) {
  const skills = {};
  for (const name of demo.known) {
    const target = groupMembers(name) ? demo.picks[name] : name;
    if (target) skills[target] = { status: 'practising', evidence: '', notes: '' };
  }
  return normalizeProgress({ skills });
}

/** Apply the ticks to real progress without ever lowering a status the learner already has. */
export function applyDemo(progress, demo = demoState()) {
  for (const [name, record] of Object.entries(demoProgress(demo).skills)) {
    const current = progress.skills[name];
    if (!current || STATUS_RANK[current.status] < STATUS_RANK.practising) {
      progress.skills[name] = { status: record.status, evidence: current?.evidence || '', notes: current?.notes || '' };
    }
  }
  return progress;
}

const label = (name) => (groupMembers(name) ? `A cloud provider` : name);

function chip(name, demo) {
  const known = demo.known.includes(name);
  const stitched = demo.justToggled === name && known ? ' just-stitched' : '';
  return `<button type="button" class="demo-chip" aria-pressed="${known}" data-action="demo-toggle" data-skill="${esc(name)}" data-focus-key="demo-${esc(name)}">${roundel(known ? 'practising' : 'not_started', { size: 22, className: stitched.trim() })}<span>${esc(label(name))}</span></button>`;
}

function providerPick(name, demo) {
  if (!groupMembers(name) || !demo.known.includes(name)) return '';
  const buttons = groupMembers(name)
    .map((member) => `<button type="button" aria-pressed="${demo.picks[name] === member}" data-action="demo-pick" data-group="${esc(name)}" data-member="${esc(member)}" data-focus-key="demo-pick-${esc(member)}">${esc(member)}</button>`)
    .join('');
  return `<div class="demo-pick" role="group" aria-label="Which cloud provider do you use?"><span>Which one?</span><div class="segmented">${buttons}</div></div>`;
}

function verdict(career, known, total, next) {
  const role = career.title;
  if (known === 0) return `<p class="demo-verdict">Tick the skills you already use. You’ll see how far you are from a ${esc(role)} role, and what still needs proof.</p>`;
  const nextLine = next ? ` Your next step: <a href="${techHref(groupMembers(next)?.[0] || next)}">${esc(label(next))}</a>.` : '';
  if (known === total) return `<p class="demo-verdict">You use every must-have for ${esc(role)}. Now prove them: readiness counts a skill once it’s backed by a public repo, a deployment or a finished project.</p>`;
  return `<p class="demo-verdict">You use <strong>${known} of ${total}</strong> must-haves. None count toward readiness yet: a skill counts once it’s backed by a public repo, a deployment or a finished project.${nextLine}</p>`;
}

const meter = (name, value, total, percent, from, className) =>
  `<div class="demo-meter ${className}"><span class="demo-meter-name">${name}</span><strong>${value} of ${total}</strong><span class="stitch-bar" role="img" aria-label="${name}: ${value} of ${total}"><span style="--p:${percent}%;--p-from:${from}%"></span></span></div>`;

export function readinessCheck() {
  const demo = demoState();
  const career = careerOf(demo.career);
  const total = career.requirements.length;
  const known = career.requirements.filter((name) => demo.known.includes(name)).length;
  const proven = roleReadiness(demoProgress(demo), projects, career).ready; // always 0: ticks are not evidence
  const percent = Math.round((known / total) * 100);
  const next = career.requirements.find((name) => !demo.known.includes(name));
  const tabs = careers
    .map((item) => `<button type="button" aria-pressed="${item.id === career.id}" data-action="demo-career" data-career="${esc(item.id)}" data-focus-key="demo-career-${esc(item.id)}">${esc(item.title.replace(' Engineer', ''))}</button>`)
    .join('');
  const chips = career.requirements.map((name) => chip(name, demo) + providerPick(name, demo)).join('');
  const pickMissing = career.requirements.some((name) => groupMembers(name) && demo.known.includes(name) && !demo.picks[name]);
  return `<section class="readiness-check" aria-labelledby="check-title">
    <div class="check-head">
      <h2 id="check-title">How close are you?</h2>
      <div class="check-roles"><span id="check-role-label">Target role</span><div class="segmented" role="group" aria-labelledby="check-role-label">${tabs}</div></div>
    </div>
    <p class="check-ask" id="check-ask">Tick the <strong>${total} must-haves</strong> for ${esc(career.title)} that you already use.</p>
    <div class="demo-chips" role="group" aria-labelledby="check-ask">${chips}</div>
    <div class="demo-readout">
      ${meter('You use', known, total, percent, demo.from, 'is-known')}
      ${meter('Proven', proven, total, 0, 0, 'is-proven')}
      ${verdict(career, known, total, next)}
    </div>
    <div class="check-actions">
      <button type="button" class="primary-btn" data-action="demo-save"${known ? '' : ' disabled'}>Save and start proving it</button>
      <span class="check-note">${pickMissing ? 'Pick your cloud provider to save it. ' : ''}Nothing is saved until you choose to. No account needed.</span>
    </div>
  </section>`;
}

/** Counts for the selected role: how many must-haves are ticked, and the share as a percent. */
export function demoCounts(demo = demoState()) {
  const career = careerOf(demo.career);
  const total = career.requirements.length;
  const known = career.requirements.filter((name) => demo.known.includes(name)).length;
  return { career, total, known, percent: Math.round((known / total) * 100) };
}

export const demoLabel = label;
