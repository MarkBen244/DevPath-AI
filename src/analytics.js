// First-party, anonymous usage analytics (see supabase/migrations/20261222000000_analytics.sql).
//
// - A random visitor id (localStorage) and session id (sessionStorage, 30 minutes idle) group events.
//   No email, account id, IP address or anything a learner types is sent.
// - Nothing is recorded on local hosts, when the browser sends Global Privacy Control or Do Not Track,
//   or in a browser that opted out (the owner's stats page opts its own browser out).
// - Events are batched and sent with the Supabase client; failures are dropped silently.
import { visitSource } from './lib/visit.js';
import { cloud } from './sync.js';

const VISITOR_KEY = 'devpath.visitor';
const SESSION_KEY = 'devpath.session';
const OPT_OUT_KEY = 'devpath.analytics-off';
const SESSION_IDLE_MS = 30 * 60 * 1000;
const FLUSH_MS = 1500;
const MAX_QUEUE = 50;
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

let queue = [];
let timer = 0;

const clip = (value, max) => (value == null || value === '' ? null : String(value).slice(0, max));

function storageGet(storage, key) {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function storageSet(storage, key, value) {
  try {
    storage.setItem(key, value);
  } catch {
    // Storage is blocked; ids last for this page only.
  }
}

export function trackingEnabled() {
  if (!cloud || typeof crypto?.randomUUID !== 'function') return false;
  if (LOCAL_HOSTS.includes(location.hostname)) return false;
  if (navigator.globalPrivacyControl === true || navigator.doNotTrack === '1') return false;
  return storageGet(localStorage, OPT_OUT_KEY) !== '1';
}

/** Stop recording events from this browser (used by the owner's stats page). */
export function optOut() {
  storageSet(localStorage, OPT_OUT_KEY, '1');
  queue = [];
}

const VALID = (id) => /^[0-9a-f-]{36}$/i.test(id || '');

function visitorId() {
  let id = storageGet(localStorage, VISITOR_KEY);
  if (!VALID(id)) {
    id = crypto.randomUUID();
    storageSet(localStorage, VISITOR_KEY, id);
  }
  return id;
}

function deviceClass() {
  const width = window.innerWidth || 0;
  if (width < 640) return 'mobile';
  if (width < 1024) return 'tablet';
  return 'desktop';
}

/** The current session id, starting a new session (and its session_start event) when needed. */
function sessionId() {
  const now = Date.now();
  let session = null;
  try {
    session = JSON.parse(storageGet(sessionStorage, SESSION_KEY) || 'null');
  } catch {
    session = null;
  }
  if (!session || !VALID(session.id) || now - Number(session.last) > SESSION_IDLE_MS) {
    session = { id: crypto.randomUUID(), last: now };
    enqueue('session_start', { ...visitSource(document.referrer, location.search, location.hostname), device: deviceClass() }, session.id);
  }
  session.last = now;
  storageSet(sessionStorage, SESSION_KEY, JSON.stringify(session));
  return session.id;
}

function enqueue(name, fields, session) {
  if (queue.length >= MAX_QUEUE) return;
  queue.push({
    visitor_id: visitorId(),
    session_id: session,
    name,
    page: clip(fields.page, 40),
    detail: clip(fields.detail, 80),
    referrer: fields.referrer ?? null,
    utm_source: fields.utm_source ?? null,
    device: fields.device ?? null,
  });
}

async function flush() {
  clearTimeout(timer);
  if (!queue.length || !cloud) return;
  const batch = queue;
  queue = [];
  try {
    // The database checks signed_in against the request's own session, so read it at send time.
    const { data } = await cloud.auth.getSession();
    const signedIn = Boolean(data?.session);
    await cloud.from('analytics_events').insert(batch.map((event) => ({ ...event, signed_in: signedIn })));
  } catch {
    // Analytics must never get in the learner's way.
  }
}

/** Record an event. fields: { page, detail } (short, non-personal values only). */
export function track(name, fields = {}) {
  if (!trackingEnabled()) return;
  const session = sessionId();
  enqueue(name, fields, session);
  clearTimeout(timer);
  timer = setTimeout(flush, FLUSH_MS);
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });
}
