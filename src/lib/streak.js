// Weekly goal and streak. A "step" is real movement: a skill moved up a level, evidence added,
// or a project moved forward. A week meets the goal when its steps reach it. A paused week
// neither breaks nor extends the streak, so a holiday or an exam week costs nothing.
// Weeks start on Monday, in the learner's own time zone.

const KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const KEEP_WEEKS = 104;
export const GOAL_CHOICES = [1, 2, 3, 5];

const pad = (n) => String(n).padStart(2, '0');

/** The Monday that starts the week containing `date`, as YYYY-MM-DD. */
export function weekKey(date = new Date()) {
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const offset = (day.getDay() + 6) % 7; // Monday = 0
  day.setDate(day.getDate() - offset);
  return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
}

/** The week before `key`. */
export function previousWeek(key) {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d - 7);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Clean the stored week maps: { weeks: {key: {n, at}}, pausedWeeks: {key: {on, at}} }. */
export function cleanWeeks(source) {
  const weeks = {};
  const pausedWeeks = {};
  const keep = (map, clean) => {
    if (!map || typeof map !== 'object' || Array.isArray(map)) return {};
    const out = {};
    for (const key of Object.keys(map).filter((k) => KEY_RE.test(k)).sort().slice(-KEEP_WEEKS)) {
      const value = clean(map[key]);
      if (value) out[key] = value;
    }
    return out;
  };
  Object.assign(weeks, keep(source?.weeks, (v) => (v && Number.isInteger(v.n) && v.n > 0 && v.n < 10_000 ? { n: v.n, at: Number.isFinite(v.at) ? v.at : 0 } : null)));
  Object.assign(pausedWeeks, keep(source?.pausedWeeks, (v) => (v && typeof v.on === 'boolean' ? { on: v.on, at: Number.isFinite(v.at) ? v.at : 0 } : null)));
  return { weeks, pausedWeeks };
}

/** Merge week maps from two devices: the higher step count wins, the latest pause choice wins, and a reset clears older weeks. */
export function mergeWeeks(a, b, resetAt = 0) {
  const weeks = {};
  for (const key of new Set([...Object.keys(a.weeks), ...Object.keys(b.weeks)])) {
    const x = a.weeks[key];
    const y = b.weeks[key];
    const winner = !x ? y : !y ? x : x.n >= y.n ? { n: x.n, at: Math.max(x.at, y.at) } : { n: y.n, at: Math.max(x.at, y.at) };
    if (winner.at >= resetAt) weeks[key] = winner;
  }
  const pausedWeeks = {};
  for (const key of new Set([...Object.keys(a.pausedWeeks), ...Object.keys(b.pausedWeeks)])) {
    const x = a.pausedWeeks[key];
    const y = b.pausedWeeks[key];
    const winner = !x ? y : !y ? x : x.at >= y.at ? x : y;
    if (winner.at >= resetAt) pausedWeeks[key] = winner;
  }
  return { weeks, pausedWeeks };
}

/** Count one step in the current week. Mutates and returns progress. */
export function recordStep(progress, now = Date.now()) {
  const key = weekKey(new Date(now));
  const current = progress.weeks[key];
  progress.weeks[key] = { n: (current?.n || 0) + 1, at: now };
  return progress;
}

/** Pause or resume the current week. Mutates and returns progress. */
export function setWeekPaused(progress, paused, now = Date.now()) {
  progress.pausedWeeks[weekKey(new Date(now))] = { on: paused, at: now };
  return progress;
}

/**
 * Where the learner stands: { goal, steps, met, paused, streak }.
 * The current week counts toward the streak once it is met; until then it doesn't break it.
 */
export function weeklyStatus(progress, goal, now = Date.now()) {
  const key = weekKey(new Date(now));
  const steps = progress.weeks[key]?.n || 0;
  const isPaused = (week) => Boolean(progress.pausedWeeks[week]?.on);
  const met = goal > 0 && steps >= goal;
  let streak = met ? 1 : 0;
  let week = previousWeek(key);
  for (let i = 0; i < KEEP_WEEKS && goal > 0; i += 1, week = previousWeek(week)) {
    if (isPaused(week)) continue;
    if ((progress.weeks[week]?.n || 0) >= goal) streak += 1;
    else break;
  }
  return { goal, steps, met, paused: isPaused(key), streak };
}

/** Whether a skill save is a step: the status rose, or evidence was added or changed. */
export function isSkillStep(rank, before, after) {
  const from = rank[before?.status || 'not_started'] ?? 0;
  const to = rank[after.status] ?? 0;
  return to > from || Boolean(after.evidence && after.evidence !== (before?.evidence || ''));
}

const PROJECT_ORDER = ['not_started', 'planned', 'in_progress', 'completed'];

/** Whether a project save is a step: its status moved forward, or a link was added or changed. */
export function isProjectStep(before, after) {
  return (
    PROJECT_ORDER.indexOf(after.status) > PROJECT_ORDER.indexOf(before?.status || 'not_started') ||
    Boolean(after.repository && after.repository !== (before?.repository || '')) ||
    Boolean(after.deployment && after.deployment !== (before?.deployment || ''))
  );
}
