// The patch roundel, icons and small markup helpers shared by every view.
// A skill's status is drawn as stitching: dashed thread when untouched, a partly
// stitched ring while exploring or learning, a closed ring when practising and a
// filled patch when demonstrated. A second outer ring means evidence is attached.
import { esc } from '../lib/html.js';
import { STATUS_NAMES, TIER_NAMES, chosenMember, groupMembers, hasEvidence, skillStatus } from '../lib/progress.js';

/** How much of the ring is stitched for each status (out of 100). */
const STITCHED = { not_started: 0, exploring: 25, learning: 55, practising: 100, demonstrated: 100 };

/**
 * The status roundel. `size` is the rendered size in px; the drawing uses a 32-unit box.
 * Decorative by default: callers put the status in text next to it.
 * `from` is the status before a save. A just-earned patch stitches on from there rather
 * than from an empty ring, and skips the stitch when the ring was already closed.
 */
export function roundel(status = 'not_started', { size = 28, evidenced = false, className = '', from = null } = {}) {
  const stitched = STITCHED[status] ?? 0;
  const earned = status === 'demonstrated';
  const start = from ? STITCHED[from] ?? 0 : 0;
  const classes = ['roundel', `status-${esc(status)}`, evidenced ? 'evidenced' : '', className, start >= 100 ? 'from-closed' : ''].filter(Boolean).join(' ');
  return `<svg class="${classes}"${start ? ` style="--from:${start}"` : ''} width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
    ${evidenced ? '<circle class="r-outer" cx="16" cy="16" r="15"/>' : ''}
    <circle class="r-base" cx="16" cy="16" r="11.5"/>
    ${earned ? '<circle class="r-fill" cx="16" cy="16" r="11.5"/>' : ''}
    ${stitched ? `<circle class="r-stitch" cx="16" cy="16" r="11.5" pathLength="100" stroke-dasharray="${stitched} 100" transform="rotate(-90 16 16)"/>` : ''}
    ${earned ? '<path class="r-check" d="M11 16.4l3.4 3.4L21 13"/>' : ''}
  </svg>`;
}

/** Status of a technology or choice group plus whether evidence is attached. */
export function skillState(progress, projects, name) {
  const status = skillStatus(progress, name);
  return { status, evidenced: status === 'demonstrated' && hasEvidence(progress, projects, name) };
}

/** Roundel for a named skill, read from progress. */
export const skillRoundel = (progress, projects, name, options = {}) => roundel(skillStatus(progress, name), { ...options, evidenced: skillState(progress, projects, name).evidenced });

/** "Cloud provider (AWS)" once a provider is chosen; otherwise the plain name. */
export function requirementLabel(progress, name) {
  if (!groupMembers(name)) return name;
  const chosen = chosenMember(progress, name);
  return chosen ? `${name} (${chosen})` : `${name} (pick one)`;
}

export const statusName = (status) => STATUS_NAMES[status] || STATUS_NAMES.not_started;
export const tierName = (tier) => TIER_NAMES[tier] || TIER_NAMES.core;

export function tierTag(tier, choiceGroup = null) {
  return `<span class="tier-tag tier-${esc(tier || 'core')}">${esc(tierName(tier))}</span>${choiceGroup ? '<span class="tier-tag tier-pick">Pick one</span>' : ''}`;
}

const ICONS = {
  overview: '<path d="M3.5 10.5 12 3.5l8.5 7V20a.5.5 0 0 1-.5.5h-5v-6h-6v6H4a.5.5 0 0 1-.5-.5z"/>',
  roadmap: '<circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="6" r="2.2"/><path d="M8.2 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.8"/>',
  technologies: '<circle cx="7" cy="7" r="3"/><circle cx="17" cy="7" r="3"/><circle cx="7" cy="17" r="3"/><circle cx="17" cy="17" r="3" stroke-dasharray="2 2"/>',
  careers: '<path d="M12 3v18M12 5.5h6l2 2.25-2 2.25h-6M12 13H6l-2 2.25L6 17.5h6"/>',
  projects: '<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>',
  advisor: '<path d="M4 5.5h16v10.5H10l-5 4v-4H4z"/><path d="M9 10.75h6"/>',
  jobs: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5.5 5.5"/>',
  innovation: '<path d="M9.5 17.5h5M10.5 20.5h3M12 3.5a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3.5z"/>',
  progress: '<path d="M4 20.5h16M7 17v-5M12 17V7M17 17v-8"/>',
  readiness: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8" fill="currentColor"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  external: '<path d="M7 17 17 7M8.5 7H17v8.5"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  list: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.75" cy="6.5" r="1" fill="currentColor"/><circle cx="4.75" cy="12" r="1" fill="currentColor"/><circle cx="4.75" cy="17.5" r="1" fill="currentColor"/>',
  signout: '<path d="M14.5 4.5H19a.5.5 0 0 1 .5.5v14a.5.5 0 0 1-.5.5h-4.5M10 16l-4-4 4-4M6 12h10"/>',
  locate: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4"/>',
};

/** An inline stroke icon. Decorative; give the control a text label. */
export const icon = (name, size = 18) =>
  `<svg class="icon icon-${name}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name] || ''}</svg>`;

/**
 * Readiness for a role as a ring of stitches, one per requirement: requirements backed by
 * evidence are sewn in gold, the rest are light basting. Decorative; callers state the count.
 */
export function readinessRing(ready, total, { size = 72 } = {}) {
  if (!total) return '';
  const step = 100 / total;
  const gap = Math.min(1.8, step * 0.3);
  const stitch = `${(step - gap).toFixed(3)} ${gap.toFixed(3)}`;
  // Centre a gap on twelve o'clock so the first stitch starts just after it.
  const ring = (cls, dashes) =>
    `<circle class="${cls}" cx="50" cy="50" r="42" pathLength="100" stroke-dasharray="${dashes}" stroke-dashoffset="${(-gap / 2).toFixed(3)}" transform="rotate(-90 50 50)"/>`;
  const sewn = ready > 0 ? ring('rr-sewn', `${Array.from({ length: Math.min(ready, total) }, () => stitch).join(' ')} 0 100`) : '';
  return `<svg class="ready-ring" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true" focusable="false">${ring('rr-base', stitch)}${sewn}</svg>`;
}

/**
 * The DevPath mark: a stitched patch with a branching route through it. Index.html's
 * favicon uses LOGO_SMALL; change both together.
 */
const LOGO_LARGE = `<circle cx="16" cy="16" r="15.5" fill="#1f3d2e"/>
    <circle cx="16" cy="16" r="12.6" fill="none" stroke="#e2b23c" stroke-width="1.3" stroke-dasharray="2.1 1.7"/>
    <path d="M16 23.5V11M16 19.5h-5.5M16 14.5h5.5" fill="none" stroke="#f4f1e8" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="10" cy="19.5" r="2.1" fill="#f4f1e8"/>
    <circle cx="22" cy="14.5" r="2.1" fill="#f4f1e8"/>
    <circle cx="16" cy="9" r="2.7" fill="#e2b23c"/>`;

/** Below 24px fine stitching turns to haze, so the small mark has a solid ring, a heavier stem and round terminals. */
export const LOGO_SMALL = `<circle cx="16" cy="16" r="16" fill="#1f3d2e"/><circle cx="16" cy="16" r="12.7" fill="none" stroke="#e2b23c" stroke-width="2.6"/><path d="M16 23.6V12M16 19.6h-4.6M16 14.8h4.6" fill="none" stroke="#f4f1e8" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="16" cy="10.4" r="3.2" fill="#e2b23c"/>`;

export const logoMark = (size = 30) =>
  `<svg class="logo-mark" width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true" focusable="false">${size < 24 ? LOGO_SMALL : LOGO_LARGE}</svg>`;
