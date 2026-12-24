// Pure progress logic: no DOM, no storage, no network. Covered by tests/progress.test.js.
import { choiceGroups } from '../data.js';
import { cleanWeeks, mergeWeeks } from './streak.js';

export const STATUS_NAMES = {
  not_started: 'Not started',
  exploring: 'Exploring',
  learning: 'Learning',
  practising: 'Practising',
  demonstrated: 'Demonstrated',
};

/** Rough visual weight of each status, used for progress bars. */
export const STATUS_PERCENT = { not_started: 0, exploring: 20, learning: 45, practising: 70, demonstrated: 100 };

/** Order of statuses from least to most advanced. */
export const STATUS_RANK = { not_started: 0, exploring: 1, learning: 2, practising: 3, demonstrated: 4 };

export const TIER_NAMES = { core: 'Must have', recommended: 'Good to have', optional: 'Optional' };

export const PROJECT_STATUS_NAMES = { not_started: 'Not started', planned: 'Planned', in_progress: 'In progress', completed: 'Completed' };

const LIST_KEYS = ['savedIdeas', 'jobAnalyses'];
const MAP_KEYS = ['skills', 'projects'];

export function emptyProgress() {
  return { skills: {}, projects: {}, savedIdeas: [], jobAnalyses: [], listStamps: {}, resetAt: 0, weeks: {}, pausedWeeks: {} };
}

const isPlainObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const asText = (value) => (typeof value === 'string' ? value : '');

/**
 * Stored records come from localStorage and from the learner's synced row, so treat them as
 * untrusted: a status must be one of the known values (views put it in class names and data
 * attributes), and text fields must be strings.
 */
function cleanRecord(key, record) {
  if (key === 'skills') {
    return { ...record, status: STATUS_NAMES[record.status] ? record.status : 'exploring', evidence: asText(record.evidence), notes: asText(record.notes) };
  }
  return {
    ...record,
    status: PROJECT_STATUS_NAMES[record.status] ? record.status : 'not_started',
    repository: asText(record.repository),
    deployment: asText(record.deployment),
    reflection: asText(record.reflection),
  };
}

/**
 * Bring stored progress (any historical shape) into the current shape.
 * Older versions stored `touched` and `done` arrays instead of per-skill records.
 */
export function normalizeProgress(raw) {
  const source = isPlainObject(raw) ? raw : {};
  const progress = emptyProgress();
  for (const key of MAP_KEYS) {
    if (isPlainObject(source[key])) {
      for (const [name, record] of Object.entries(source[key])) {
        if (isPlainObject(record)) progress[key][name] = cleanRecord(key, record);
      }
    }
  }
  if (Object.keys(progress.skills).length === 0) {
    for (const name of Array.isArray(source.touched) ? source.touched : []) {
      progress.skills[name] ||= { status: 'exploring', evidence: '', notes: '' };
    }
    for (const name of Array.isArray(source.done) ? source.done : []) {
      progress.skills[name] = { evidence: '', notes: '', ...progress.skills[name], status: 'demonstrated' };
    }
  }
  for (const key of LIST_KEYS) {
    if (Array.isArray(source[key])) progress[key] = [...source[key]];
  }
  if (isPlainObject(source.listStamps)) {
    for (const key of LIST_KEYS) {
      if (Number.isFinite(source.listStamps[key])) progress.listStamps[key] = source.listStamps[key];
    }
  }
  progress.resetAt = Number.isFinite(source.resetAt) ? source.resetAt : 0;
  Object.assign(progress, cleanWeeks(source));
  return progress;
}

export function hasLocalData(profile, progress) {
  return Boolean(
    (profile && (profile.name || profile.targetCareer)) ||
      Object.keys(progress.skills).length ||
      Object.keys(progress.projects).length ||
      progress.savedIdeas.length ||
      progress.jobAnalyses.length,
  );
}

/**
 * Compare two progress snapshots and stamp what changed with `now`, so that
 * merges between devices can keep the most recent edit of each record.
 */
export function stampChanges(before, after, now) {
  const next = normalizeProgress(after);
  for (const key of MAP_KEYS) {
    for (const [name, record] of Object.entries(next[key])) {
      const previous = before[key][name];
      const { updatedAt: _a, ...currentFields } = record;
      const { updatedAt: _b, ...previousFields } = previous || {};
      if (!previous || JSON.stringify(currentFields) !== JSON.stringify(previousFields)) {
        next[key][name] = { ...record, updatedAt: now };
      }
    }
  }
  for (const key of LIST_KEYS) {
    if (JSON.stringify(next[key]) !== JSON.stringify(before[key])) next.listStamps[key] = now;
  }
  return next;
}

/**
 * Merge two progress snapshots from different devices or tabs.
 * Per skill/project record the newest edit wins; lists are taken from the side
 * edited most recently; a reset removes everything edited before it.
 */
export function mergeProgress(localRaw, remoteRaw) {
  const local = normalizeProgress(localRaw);
  const remote = normalizeProgress(remoteRaw);
  const merged = emptyProgress();
  merged.resetAt = Math.max(local.resetAt, remote.resetAt);
  for (const key of MAP_KEYS) {
    const names = new Set([...Object.keys(local[key]), ...Object.keys(remote[key])]);
    for (const name of names) {
      const a = local[key][name];
      const b = remote[key][name];
      const winner = !a ? b : !b ? a : (a.updatedAt || 0) >= (b.updatedAt || 0) ? a : b;
      if ((winner.updatedAt || 0) >= merged.resetAt) merged[key][name] = { ...winner };
    }
  }
  for (const key of LIST_KEYS) {
    const a = local.listStamps[key] || 0;
    const b = remote.listStamps[key] || 0;
    const stamp = Math.max(a, b);
    const list = a >= b ? local[key] : remote[key];
    merged[key] = stamp >= merged.resetAt ? [...list] : [];
    if (stamp) merged.listStamps[key] = stamp;
  }
  Object.assign(merged, mergeWeeks(local, remote, merged.resetAt));
  return merged;
}

/** Keep the profile that was edited most recently. */
export function mergeProfile(local, remote) {
  if (!remote) return local || null;
  if (!local) return remote;
  return (local.updatedAt || 0) > (remote.updatedAt || 0) ? local : remote;
}

const ownStatus = (progress, name) => progress.skills[name]?.status || 'not_started';

/** The members of a "learn one of these" group, or null when `name` is an ordinary technology. */
export const groupMembers = (name) => choiceGroups[name] || null;

/**
 * The member of a choice group the learner is furthest along with, or null if none is started.
 * Ties go to the earlier member, so the answer is stable.
 */
export function chosenMember(progress, group) {
  const members = groupMembers(group) || [];
  let best = null;
  for (const name of members) {
    const rank = STATUS_RANK[ownStatus(progress, name)];
    if (rank > 0 && (!best || rank > STATUS_RANK[ownStatus(progress, best)])) best = name;
  }
  return best;
}

/** Status of a technology; for a choice group, the status of its most advanced member. */
export function skillStatus(progress, name) {
  if (!groupMembers(name)) return ownStatus(progress, name);
  const member = chosenMember(progress, name);
  return member ? ownStatus(progress, member) : 'not_started';
}
export const isDemonstrated = (progress, name) => skillStatus(progress, name) === 'demonstrated';
export const isStarted = (progress, name) => skillStatus(progress, name) !== 'not_started';

function projectEvidence(progress, projects, skillName) {
  return projects.some((project) => {
    const record = progress.projects[project.id];
    return project.skills.includes(skillName) && record?.status === 'completed' && Boolean(record.repository || record.deployment);
  });
}

/** A skill counts as evidenced if it is demonstrated with a link, or a completed mapped project has a link. */
export function hasEvidence(progress, projects, skillName) {
  const members = groupMembers(skillName);
  if (members) return projectEvidence(progress, projects, skillName) || members.some((name) => hasEvidence(progress, projects, name));
  const skill = progress.skills[skillName];
  if (skill?.status === 'demonstrated' && skill.evidence) return true;
  return projectEvidence(progress, projects, skillName);
}

export function roleReadiness(progress, projects, career) {
  const rows = career.requirements.map((name) => ({
    name,
    status: projectEvidence(progress, projects, name) ? 'demonstrated' : skillStatus(progress, name),
    evidenced: hasEvidence(progress, projects, name),
  }));
  const ready = rows.filter((row) => row.status === 'demonstrated' && row.evidenced).length;
  return { rows, ready, total: rows.length, percent: rows.length ? Math.round((ready / rows.length) * 100) : 0 };
}

const isPractised = (progress, name) => STATUS_RANK[skillStatus(progress, name)] >= STATUS_RANK.practising;

/**
 * The next must-have technology in roadmap order that is not yet practised or demonstrated.
 * For a "pick one" group the step is the group itself until the learner practises one member.
 * Falls back to good-to-have topics once every must-have is practised.
 */
export function currentTech(progress, technologies) {
  const pick = (tier) => {
    for (const tech of technologies) {
      if (tier && (tech.tier || 'core') !== tier) continue;
      const name = tech.choiceGroup || tech.name;
      if (!isPractised(progress, name)) return name;
    }
    return null;
  };
  return pick('core') || pick('recommended') || pick(null) || technologies[0].name;
}

/** Stage of a technology, or of the first member of a choice group. */
export function stageIndexOf(stages, techName) {
  const name = groupMembers(techName)?.[0] || techName;
  const index = stages.findIndex((stage) => stage.items.includes(name));
  return index === -1 ? 0 : index;
}

/** Rules-based next steps for a target career: missing prerequisites first, then core skills. */
export function recommendNextSteps(progress, technologies, career, limit = 3) {
  const seen = new Set();
  const steps = [];
  for (const name of career.requirements) {
    if (isDemonstrated(progress, name)) continue;
    const members = groupMembers(name);
    const chosen = members ? chosenMember(progress, name) : name;
    const tech = technologies.find((item) => item.name === (chosen || members?.[0]));
    const missing = tech?.prerequisites.find((pre) => !isPractised(progress, pre));
    let step;
    if (missing) step = { name: missing, reason: `${missing} is a prerequisite for ${chosen || name} in the ${career.title} path.` };
    else if (members && !chosen) step = { name, reason: `${career.title} roles expect one cloud provider. Pick one of ${members.join(', ')} and go deep on it.` };
    else step = { name: chosen, reason: `${chosen} is a core ${career.title} skill and is currently marked ${STATUS_NAMES[skillStatus(progress, chosen)]}.` };
    if (seen.has(step.name)) continue;
    seen.add(step.name);
    steps.push(step);
    if (steps.length === limit) break;
  }
  return steps;
}
