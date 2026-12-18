// Device-local state: an in-memory cache backed by localStorage.
// Every local edit is stamped (see stampChanges) so it can be merged with other devices later.
import { normalizeProgress, stampChanges } from './lib/progress.js';

const KEYS = { profile: 'devpath-profile', progress: 'devpath-progress', sync: 'devpath-sync' };

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be full or disabled (private mode). The in-memory copy still works for this visit.
  }
}

let profileCache = read(KEYS.profile, null);
let progressCache = normalizeProgress(read(KEYS.progress, {}));
let revision = 0;
const listeners = new Set();

/** Subscribe to changes. `source` is 'local' (an edit here), 'remote', 'merge' or 'other-tab'. */
export function onChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const emit = (source) => listeners.forEach((listener) => listener(source));

export const getProfile = () => (profileCache ? { ...profileCache } : null);
export const getProgress = () => structuredClone(progressCache);
export const snapshot = () => ({ profile: getProfile(), progress: getProgress() });

/** Number of local edits made in this tab; used by sync to know whether an upload is still current. */
export const localRevision = () => revision;

/** Apply an edit to progress. The mutator may change the draft in place or return a new object. */
export function updateProgress(mutator) {
  const before = progressCache;
  const draft = structuredClone(before);
  const result = mutator(draft) ?? draft;
  progressCache = stampChanges(before, result, Date.now());
  write(KEYS.progress, progressCache);
  revision += 1;
  emit('local');
}

export function updateProfile(mutator) {
  const draft = { ...(profileCache || {}) };
  const result = mutator(draft) ?? draft;
  profileCache = { ...result, updatedAt: Date.now() };
  write(KEYS.profile, profileCache);
  revision += 1;
  emit('local');
}

/** Replace everything without counting it as a local edit (data that came from the server). */
export function replaceAll({ profile, progress }, source = 'remote') {
  profileCache = profile ? { ...profile } : null;
  progressCache = normalizeProgress(progress);
  write(KEYS.profile, profileCache);
  write(KEYS.progress, progressCache);
  emit(source);
}

export function clearAll() {
  profileCache = null;
  progressCache = normalizeProgress({});
  write(KEYS.profile, null);
  write(KEYS.progress, null);
  write(KEYS.sync, null);
  emit('remote');
}

/** Sync bookkeeping shared by all tabs: which account the local copy belongs to, its server version, and unsynced edits. */
export const readSyncMeta = () => ({ userId: null, version: null, dirty: false, ...read(KEYS.sync, {}) });
export const writeSyncMeta = (meta) => write(KEYS.sync, meta);

// Keep tabs consistent: another tab's edits arrive through the storage event.
window.addEventListener('storage', (event) => {
  if (event.key !== null && event.key !== KEYS.profile && event.key !== KEYS.progress) return;
  profileCache = read(KEYS.profile, null);
  progressCache = normalizeProgress(read(KEYS.progress, {}));
  emit('other-tab');
});
