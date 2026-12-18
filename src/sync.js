// Cloud sync with Supabase.
//
// - Edits are saved locally at once and uploaded after a short pause (debounced), not on every keystroke or page view.
// - Uploads use optimistic concurrency: the update only applies if the row's `version` is the one this device last saw.
//   If another device or tab wrote in the meantime, we fetch its copy, merge record by record, and retry.
// - The server sets `version` and `updated_at` itself (see the migration), so clocks on devices don't matter for ordering rows.
import * as store from './store.js';
import { emptyProgress, hasLocalData, mergeProfile, mergeProgress, normalizeProgress } from './lib/progress.js';

const config = window.DEVPATH_SUPABASE_CONFIG || {};
const configured = Boolean(
  window.supabase?.createClient && /^https:\/\//.test(config.url || '') && config.anonKey && !String(config.anonKey).includes('YOUR_'),
);

export const cloud = configured ? window.supabase.createClient(config.url, config.anonKey) : null;

const DEBOUNCE_MS = 800;
const RETRY_MS = 15_000;
const MAX_CONFLICT_RETRIES = 3;

let currentUser = null;
let timer = 0;
let inFlight = null;
let hooks = { onStatus() {}, onMerged() {} };

/** onStatus(status) receives 'pending' | 'synced' | 'error'. onMerged() runs after another device's changes were merged in. */
export function configureSync(nextHooks) {
  hooks = { ...hooks, ...nextHooks };
}

export const displayName = (user) => user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Learner';

function schedulePush(delay = DEBOUNCE_MS) {
  clearTimeout(timer);
  timer = setTimeout(() => flush(), delay);
}

store.onChange((source) => {
  if (source !== 'local' || !cloud || !currentUser) return;
  const meta = store.readSyncMeta();
  if (meta.userId === currentUser.id && !meta.dirty) store.writeSyncMeta({ ...meta, dirty: true });
  hooks.onStatus('pending');
  schedulePush();
});

const fetchRow = () => cloud.from('learner_state').select('profile,progress,version').eq('user_id', currentUser.id).maybeSingle();

/** Upload pending local edits now. Resolves to true when the server has the latest local copy. */
export async function flush() {
  if (!cloud || !currentUser) return false;
  clearTimeout(timer);
  if (inFlight) await inFlight;
  if (!currentUser || !store.readSyncMeta().dirty) return true;
  inFlight = push(0).finally(() => {
    inFlight = null;
  });
  return inFlight;
}

async function push(attempt) {
  const userId = currentUser.id;
  const startRevision = store.localRevision();
  const { profile, progress } = store.snapshot();
  const meta = store.readSyncMeta();
  const row = { profile: profile || {}, progress };

  let result;
  if (meta.version == null) {
    result = await cloud.from('learner_state').insert({ user_id: userId, ...row }).select('version').single();
    if (result.error?.code === '23505') return resolveConflict(attempt); // a row already exists
  } else {
    result = await cloud.from('learner_state').update(row).eq('user_id', userId).eq('version', meta.version).select('version').maybeSingle();
    if (!result.error && !result.data) return resolveConflict(attempt); // someone else wrote first
  }

  if (currentUser?.id !== userId) return false;
  if (result.error) {
    hooks.onStatus('error', result.error);
    schedulePush(RETRY_MS);
    return false;
  }
  const changedMeanwhile = store.localRevision() !== startRevision;
  store.writeSyncMeta({ userId, version: result.data.version, dirty: changedMeanwhile });
  if (changedMeanwhile) schedulePush();
  else hooks.onStatus('synced');
  return true;
}

async function resolveConflict(attempt) {
  const userId = currentUser.id;
  if (attempt >= MAX_CONFLICT_RETRIES) {
    hooks.onStatus('error');
    schedulePush(RETRY_MS);
    return false;
  }
  const { data, error } = await fetchRow();
  if (currentUser?.id !== userId) return false;
  if (error) {
    hooks.onStatus('error', error);
    schedulePush(RETRY_MS);
    return false;
  }
  if (data) {
    const local = store.snapshot();
    store.replaceAll(
      { profile: mergeProfile(local.profile, data.profile), progress: mergeProgress(local.progress, data.progress) },
      'merge',
    );
    hooks.onMerged();
  }
  store.writeSyncMeta({ userId, version: data ? data.version : null, dirty: true });
  return push(attempt + 1);
}

/**
 * Load the account's saved state after sign-in.
 * Returns { status: 'ready' } or { status: 'needs-import', profile, progress } or { status: 'error' }.
 */
export async function startSession(user) {
  currentUser = user;
  const { data, error } = await fetchRow();
  if (currentUser?.id !== user.id) return { status: 'error' };
  if (error) {
    hooks.onStatus('error', error);
    return { status: 'error' };
  }
  const meta = store.readSyncMeta();
  const local = store.snapshot();
  const sameUser = meta.userId === user.id;
  const fallbackProfile = { name: displayName(user) };

  if (data) {
    if (sameUser && meta.dirty) {
      // Edits made here before they reached the server: merge rather than overwrite.
      store.replaceAll({ profile: mergeProfile(local.profile, data.profile), progress: mergeProgress(local.progress, data.progress) }, 'merge');
      store.writeSyncMeta({ userId: user.id, version: data.version, dirty: true });
      flush();
    } else {
      const remoteProfile = data.profile && Object.keys(data.profile).length ? data.profile : fallbackProfile;
      store.replaceAll({ profile: remoteProfile, progress: normalizeProgress(data.progress) }, 'remote');
      store.writeSyncMeta({ userId: user.id, version: data.version, dirty: false });
      hooks.onStatus('synced');
    }
    return { status: 'ready' };
  }

  // No saved row yet. Offer to import this browser's progress, unless it belongs to a different account.
  const belongsToOtherAccount = Boolean(meta.userId) && !sameUser;
  if (!belongsToOtherAccount && hasLocalData(local.profile, local.progress)) {
    return { status: 'needs-import', profile: { ...fallbackProfile, ...local.profile }, progress: local.progress };
  }
  await createAccountState(fallbackProfile, emptyProgress());
  return { status: 'ready' };
}

/** Make the given state the account's first saved row. */
export async function createAccountState(profile, progress) {
  store.replaceAll({ profile, progress }, 'remote');
  store.writeSyncMeta({ userId: currentUser.id, version: null, dirty: true });
  return flush();
}

/** Forget the signed-in user and wipe the local copy (used on sign-out and account deletion). */
export function endSession() {
  clearTimeout(timer);
  currentUser = null;
  store.clearAll();
}

if (cloud) {
  // Best effort: send pending edits when the tab is hidden or the connection returns.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });
  window.addEventListener('online', () => flush());
}
