// Pure helpers for public profiles, shared by the views and the tests.
import { normalizeProgress } from './progress.js';

/** The handle rule, identical to the public_profiles.handle check in the database. */
export const HANDLE_PATTERN = '^[a-z0-9](?:[a-z0-9\\-]{1,28}[a-z0-9])$';
const HANDLE_RE = new RegExp(HANDLE_PATTERN);

/** A handle as stored: lower case, trimmed. Returns '' when it is not valid. */
export function cleanHandle(value) {
  const handle = String(value || '').trim().toLowerCase();
  return HANDLE_RE.test(handle) ? handle : '';
}

/** Progress rebuilt from a public profile, so the normal readiness rules apply to it. */
export function profileProgress(data) {
  const skills = {};
  for (const skill of data?.skills || []) skills[skill.name] = { status: 'demonstrated', evidence: skill.evidence, notes: '' };
  const projectRecords = {};
  for (const project of data?.projects || []) projectRecords[project.id] = { status: 'completed', repository: project.repository, deployment: project.deployment, reflection: '' };
  return normalizeProgress({ skills, projects: projectRecords });
}
