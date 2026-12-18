// Pure progress logic: no DOM, no storage, no network. Covered by tests/progress.test.js.

export const STATUS_NAMES = {
  not_started: 'Not started',
  exploring: 'Exploring',
  learning: 'Learning',
  practising: 'Practising',
  demonstrated: 'Demonstrated',
};

/** Rough visual weight of each status, used for progress bars. */
export const STATUS_PERCENT = { not_started: 0, exploring: 20, learning: 45, practising: 70, demonstrated: 100 };

export const PROJECT_STATUS_NAMES = { not_started: 'Not started', planned: 'Planned', in_progress: 'In progress', completed: 'Completed' };

const LIST_KEYS = ['savedIdeas', 'jobAnalyses'];
const MAP_KEYS = ['skills', 'projects'];

export function emptyProgress() {
  return { skills: {}, projects: {}, savedIdeas: [], jobAnalyses: [], listStamps: {}, resetAt: 0 };
}

const isPlainObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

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
        if (isPlainObject(record)) progress[key][name] = { ...record };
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
  return merged;
}

/** Keep the profile that was edited most recently. */
export function mergeProfile(local, remote) {
  if (!remote) return local || null;
  if (!local) return remote;
  return (local.updatedAt || 0) > (remote.updatedAt || 0) ? local : remote;
}

export const skillStatus = (progress, name) => progress.skills[name]?.status || 'not_started';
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

/** The first technology in roadmap order that is not yet practised or demonstrated. */
export function currentTech(progress, technologies) {
  const next = technologies.find((tech) => !['demonstrated', 'practising'].includes(skillStatus(progress, tech.name)));
  return (next || technologies[0]).name;
}

export function stageIndexOf(stages, techName) {
  const index = stages.findIndex((stage) => stage.items.includes(techName));
  return index === -1 ? 0 : index;
}

/** Rules-based next steps for a target career: missing prerequisites first, then core skills. */
export function recommendNextSteps(progress, technologies, career, limit = 3) {
  const seen = new Set();
  const steps = [];
  for (const name of career.requirements) {
    if (isDemonstrated(progress, name)) continue;
    const tech = technologies.find((item) => item.name === name);
    const missing = tech?.prerequisites.find((pre) => !['practising', 'demonstrated'].includes(skillStatus(progress, pre)));
    const step = missing
      ? { name: missing, reason: `${missing} is a prerequisite for ${name} in the ${career.title} path.` }
      : { name, reason: `${name} is a core ${career.title} skill and is currently marked ${STATUS_NAMES[skillStatus(progress, name)]}.` };
    if (seen.has(step.name)) continue;
    seen.add(step.name);
    steps.push(step);
    if (steps.length === limit) break;
  }
  return steps;
}
