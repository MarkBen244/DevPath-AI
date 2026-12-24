// Entry point: routing, rendering, event handling and auth wiring.
import { optOut, track } from './analytics.js';
import { measureVitals } from './vitals.js';
import { projects, technologies } from './data.js';
import { checkGitHubEvidence } from './lib/evidence.js';
import { safeHttpUrl } from './lib/html.js';
import { pageMeta } from './lib/meta.js';
import { getBase, legacyHashPath, pageHref, parseRoute, setBase } from './lib/routes.js';
import { matchJobSkills } from './lib/jobs.js';
import { STATUS_RANK, emptyProgress, roleReadiness, skillStatus } from './lib/progress.js';
import { isProjectStep, isSkillStep, recordStep, setWeekPaused } from './lib/streak.js';
import { state } from './state.js';
import * as store from './store.js';
import { cloud, configureSync, createAccountState, displayName, endSession, flush, startSession } from './sync.js';
import { jumpTo, mountMap } from './map.js';
import { playEntrance } from './motion.js';
import { closeModal, isModalOpen, openModal, toast } from './ui.js';
import { careerPage, careersPage, readinessPage } from './views/careers.js';
import { authCallback, landing } from './views/landing.js';
import { notFoundPage, syncLabel, targetCareer } from './views/layout.js';
import { dashboard, roadmap, technologiesPage, technologyPage } from './views/learning.js';
import { authDialog, deleteAccountDialog, importDialog } from './views/modals.js';
import { progressPage } from './views/progress.js';
import { innovationPage, projectPage, projectsPage } from './views/projects.js';
import { applyDemo, demoCounts, demoLabel, demoState } from './views/readiness-check.js';
import { statsPage } from './views/stats.js';
import { skillState } from './views/patch.js';
import { cleanHandle, profileUrl, publicProfilePage } from './views/profile.js';
import { downloadProgressCard } from './lib/card.js';
import { advisorContext, advisorPage, jobAnalysisPage } from './views/tools.js';

const app = document.getElementById('app');
// Pages pre-rendered at build time already show their content; the first render replaces it
// with the same markup, so it skips the arrival motion instead of hiding and replaying it.
let skipMotionOnce = app.hasAttribute('data-prerendered');
app.removeAttribute('data-prerendered');

// The site's base path: "/DevPath-AI/" on GitHub Pages, "/" locally. This file is <base>/src/main.js.
setBase(new URL('../', import.meta.url).pathname);

// Refuse to run inside another site's frame, so nobody can overlay the sign-in or delete-account
// forms (clickjacking). GitHub Pages cannot send frame-ancestors or X-Frame-Options headers, so the
// check lives here. Local hosts are exempt so editor previews keep working.
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];
if (window.top !== window.self && !LOCAL_HOSTS.includes(location.hostname)) {
  app.textContent = 'DevPath can’t be shown inside another website. Open it directly in your browser.';
  throw new Error('DevPath does not run inside frames on other sites.');
}

/* ---------- Routing ---------- */

/** Supabase email links come back as #access_token=… or #error=…, which must not be read as app routes. */
const authHashParams = () => {
  const raw = location.hash.slice(1);
  return /(^|&)(access_token|error|error_description)=/.test(raw) ? new URLSearchParams(raw) : null;
};

function applyRoute() {
  if (authHashParams()) {
    Object.assign(state, { page: 'auth-callback', tech: null, project: null, career: null, mapFocus: null });
    return;
  }
  Object.assign(state, parseRoute(location.pathname, location.search));
  // A deep link to a technology or stage on the map always shows the map with every tier.
  if (state.page === 'roadmap' && state.mapFocus) Object.assign(state, { mapView: 'map', mapTiers: ['core', 'recommended', 'optional'] });
}

/** Links shared before pages had real URLs (#tech/Docker) are rewritten to their path, in place. */
function upgradeLegacyHash() {
  const path = legacyHashPath(location.hash);
  if (path) history.replaceState(null, '', path);
  return Boolean(path);
}

/** Everything that happens when the URL changes: from a link, Back/Forward, or code. */
function onRouteChange() {
  handleAuthCallbackHash();
  applyRoute();
  markExplored();
  trackPageView();
  renderRoute();
  loadRemote();
}

/** Go to a page inside the app without reloading. */
function navigate(path, { replace = false } = {}) {
  if (replace) history.replaceState(null, '', path);
  else history.pushState(null, '', path);
  onRouteChange();
}

/** Follow a plain click on a link to another DevPath page in place; anything else is left to the browser. */
function followLink(event, link) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if ((link.target && link.target !== '_self') || link.hasAttribute('download')) return;
  const url = new URL(link.href, location.href);
  if (url.origin !== location.origin || !url.pathname.startsWith(getBase())) return;
  if (/\.[a-z0-9]+$/i.test(url.pathname)) return; // a file such as sitemap.xml, not a page
  const target = url.pathname + url.search;
  if (target === location.pathname + location.search && url.hash) return; // an anchor on this page
  event.preventDefault();
  if (target !== location.pathname + location.search || location.hash) navigate(target);
}

/** Opening a technology page records it as explored, once. This is an action on navigation, not a side effect of rendering. */
function markExplored() {
  if (navigator.userAgent.includes('DevPathPrerender')) return; // the build's snapshot is not a visit
  if (state.page !== 'tech' || !technologies.some((tech) => tech.name === state.tech)) return;
  if (store.getProgress().skills[state.tech]) return;
  store.updateProgress((progress) => {
    progress.skills[state.tech] = { status: 'exploring', evidence: '', notes: '' };
  });
}

function handleAuthCallbackHash() {
  const params = authHashParams();
  if (!params) return;
  const error = params.get('error_description') || params.get('error');
  if (error || !cloud) {
    toast(error ? `Sign-in link problem: ${error.replace(/\+/g, ' ')}` : 'Sign-in is not configured');
    history.replaceState(null, '', pageHref('home'));
    applyRoute();
  }
}

/** Record a page view for analytics: the page, and the technology, project, career or map focus it shows. */
function trackPageView() {
  if (['auth-callback', 'stats'].includes(state.page)) return;
  if (state.page === 'u') return track('page_view', { page: 'u' }); // not the handle: views of a person stay unrecorded
  const page = state.page === 'home' ? (store.getProfile() || state.user ? 'dashboard' : 'landing') : state.page;
  track('page_view', { page, detail: state.tech || state.project || state.career || state.mapFocus });
}

/* ---------- Rendering ---------- */

function view() {
  const hasProfile = Boolean(store.getProfile() || state.user);
  switch (state.page) {
    case 'auth-callback': return authCallback();
    case 'home': return hasProfile ? dashboard() : landing();
    case 'dashboard': return dashboard();
    case 'roadmap': return roadmap();
    case 'technologies': return technologiesPage();
    case 'tech': return technologyPage(state.tech);
    case 'careers': return careersPage();
    case 'career': return careerPage(state.career);
    case 'projects': return projectsPage();
    case 'project': return projectPage(state.project);
    case 'progress': return progressPage();
    case 'readiness': return readinessPage();
    case 'advisor': return advisorPage();
    case 'job-analysis': return jobAnalysisPage();
    case 'innovation': return innovationPage();
    case 'not-found': return notFoundPage();
    case 'stats': return statsPage();
    case 'u': return publicProfilePage();
    default: return dashboard();
  }
}

/** A selector that finds the "same" control after a re-render, so focus is not lost. */
function focusSelector(element) {
  if (!element || element === document.body || !app.contains(element)) return null;
  if (element.dataset.focusKey) return `[data-focus-key="${CSS.escape(element.dataset.focusKey)}"]`;
  if (element.id) return `#${CSS.escape(element.id)}`;
  const form = element.closest('form[data-form]');
  if (form && element.name) return `form[data-form="${CSS.escape(form.dataset.form)}"] [name="${CSS.escape(element.name)}"]`;
  if (form && element.type === 'submit') return `form[data-form="${CSS.escape(form.dataset.form)}"] [type="submit"]`;
  const href = element.getAttribute('href');
  if (href) return `a[href="${CSS.escape(href)}"]`;
  if (element.dataset.action) return `[data-action="${CSS.escape(element.dataset.action)}"]`;
  return null;
}

let lastRouteKey = null;
/** The control the last click or submit came from (a selector), for anchoring a re-render. */
let lastControl = null;

/** Where an on-screen control sits now, so a re-render can put it back there. */
function anchorFor(selector) {
  const element = selector ? app.querySelector(selector) : null;
  if (!element) return null;
  const { top, bottom } = element.getBoundingClientRect();
  return top < window.innerHeight && bottom > 0 ? { selector, top } : null;
}

function render() {
  applyRoute();
  const routeKey = `${state.page}|${location.pathname}${location.search}`;
  const sameRoute = routeKey === lastRouteKey;
  const scrollY = window.scrollY;
  const focus = sameRoute ? focusSelector(document.activeElement) : null;
  // A same-route re-render keeps the control the learner used where it was on screen, even
  // when something above it changes height (a status line that now wraps). Clicking a button
  // does not focus it in every browser, so the control the click or submit came from stands in.
  const anchor = sameRoute ? anchorFor(focus) || anchorFor(lastControl) : null;
  lastControl = null;
  app.innerHTML = view();
  state.justEarned = null;
  document.title = pageMeta(state).title;
  if (sameRoute) {
    window.scrollTo(0, scrollY);
    if (focus) app.querySelector(focus)?.focus({ preventScroll: true });
    const control = anchor && app.querySelector(anchor.selector);
    const drift = control ? control.getBoundingClientRect().top - anchor.top : 0;
    if (Math.abs(drift) >= 1) window.scrollBy(0, drift);
  } else if (lastRouteKey !== null) {
    const target = location.hash.length > 1 && !authHashParams() ? document.getElementById(location.hash.slice(1)) : null;
    if (target) target.scrollIntoView({ block: 'start' });
    else window.scrollTo(0, 0);
    const heading = app.querySelector('main h1');
    if (heading && !isModalOpen() && !state.mapFocus) {
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
  }
  // Motion plays on arrival at a route, never on a same-route re-render.
  const animate = !sameRoute && !skipMotionOnce;
  skipMotionOnce = false;
  mountMap(app, { animate, focusId: sameRoute ? null : state.mapFocus });
  if (animate) playEntrance(app);
  lastRouteKey = routeKey;
}

/** Route changes fade the main area out, then the new page in, where the browser supports view transitions. */
function renderRoute() {
  if (document.startViewTransition && !reducedMotion() && lastRouteKey !== null && !isModalOpen()) document.startViewTransition(() => render());
  else render();
}

/** Re-render for changes that did not come from this tab, without wiping what the user is typing. */
function renderIfIdle() {
  const active = document.activeElement;
  if (active && app.contains(active) && active.matches('input, textarea, select')) return;
  if (isModalOpen()) return;
  render();
}

function updateSyncLabel() {
  const label = document.getElementById('sync-status');
  if (!label) return;
  label.textContent = syncLabel();
  label.className = `sync-${state.syncStatus}`;
}

/* ---------- Supabase helpers ---------- */

let statsRequest = 0;

/** Load the owner-only usage report for #stats. The database decides who may read it. */
async function loadStats() {
  if (state.page !== 'stats') return;
  if (!cloud || !state.user) {
    state.stats = { ...state.stats, status: state.authPending ? 'loading' : 'signed-out', data: null };
    return render();
  }
  const request = ++statsRequest;
  state.stats = { ...state.stats, status: 'loading' };
  render();
  const [{ data, error }, vitals] = await Promise.all([
    cloud.rpc('analytics_report', { p_days: state.stats.days }),
    cloud.rpc('analytics_vitals', { p_days: state.stats.days }),
  ]);
  if (request !== statsRequest) return;
  if (error) state.stats = { ...state.stats, status: error.code === '42501' ? 'denied' : 'error', data: null };
  else {
    state.stats = { ...state.stats, status: 'ready', data: { ...data, vitals: Array.isArray(vitals.data) ? vitals.data : [] } };
    optOut(); // the owner's own browsing should not count
  }
  if (state.page === 'stats') render();
}

/** Everything a page loads from the server after it renders. */
function loadRemote() {
  loadStats();
  loadPublicProfile();
  loadOwnProfile();
}

let profileRequest = 0;

/** The profile shown at /u/?h=handle, from the public_profile() database function. */
async function loadPublicProfile() {
  if (state.page !== 'u') return;
  const handle = cleanHandle(state.handle);
  if (!cloud || !handle) {
    state.publicProfile = { handle: handle || state.handle, status: 'missing', data: null };
    return render();
  }
  if (state.publicProfile.handle === handle && state.publicProfile.status === 'ready') return;
  const request = ++profileRequest;
  state.publicProfile = { handle, status: 'loading', data: null };
  render();
  const { data, error } = await cloud.rpc('public_profile', { p_handle: handle });
  if (request !== profileRequest) return;
  state.publicProfile = { handle, status: error ? 'error' : data ? 'ready' : 'missing', data: error ? null : data };
  if (state.page === 'u') render();
}

/** The signed-in learner's own public profile row, for the sharing controls on My progress. */
async function loadOwnProfile(force = false) {
  if (state.page !== 'progress' || !cloud || !state.user) return;
  if (!force && state.ownProfile.userId === state.user.id && ['ready', 'loading'].includes(state.ownProfile.status)) return;
  const userId = state.user.id;
  state.ownProfile = { userId, status: 'loading', data: null };
  const { data, error } = await cloud.from('public_profiles').select('handle,display_name').eq('user_id', userId).maybeSingle();
  if (state.user?.id !== userId) return;
  state.ownProfile = { userId, status: error ? 'error' : 'ready', data: error ? null : data };
  if (state.page === 'progress') renderIfIdle();
}

async function submitPublicProfile(form) {
  if (!cloud || !state.user) return toast('Sign in to publish a profile');
  const values = new FormData(form);
  const handle = cleanHandle(values.get('handle'));
  const displayName = String(values.get('display_name') || '').trim().slice(0, 60);
  if (!handle) return toast('Choose a handle of 3–30 lower-case letters, numbers or hyphens, starting and ending with a letter or number');
  if (!displayName) return toast('Add the name to show on your profile');
  const submit = form.querySelector('[type="submit"]');
  submit.disabled = true;
  const firstTime = !state.ownProfile.data;
  const { data, error } = await cloud
    .from('public_profiles')
    .upsert({ user_id: state.user.id, handle, display_name: displayName }, { onConflict: 'user_id' })
    .select('handle,display_name')
    .single();
  submit.disabled = false;
  if (error) return toast(error.code === '23505' ? `@${handle} is taken. Try another handle.` : 'Couldn’t save your profile. Try again.');
  state.ownProfile = { userId: state.user.id, status: 'ready', data };
  state.publicProfile = { handle: null, status: 'idle', data: null };
  if (firstTime) track('profile_published');
  render();
  toast(firstTime ? 'Your profile is live' : 'Profile updated');
}

async function unpublishProfile() {
  if (!cloud || !state.user || !confirm('Unpublish your profile? The link will stop working, and your handle becomes free for others.')) return;
  const { error } = await cloud.from('public_profiles').delete().eq('user_id', state.user.id);
  if (error) return toast('Couldn’t unpublish. Try again.');
  state.ownProfile = { userId: state.user.id, status: 'ready', data: null };
  render();
  toast('Profile unpublished');
}

/** The progress card for the learner's target role: only skills backed by evidence are shown as proven. */
async function saveProgressCard() {
  const profile = store.getProfile() || {};
  const progress = store.getProgress();
  const career = targetCareer(profile);
  const readiness = roleReadiness(progress, projects, career);
  const skills = technologies.filter((tech) => skillState(progress, projects, tech.name).evidenced && skillStatus(progress, tech.name) === 'demonstrated').map((tech) => tech.name);
  const handle = state.ownProfile.data?.handle;
  try {
    await downloadProgressCard({
      name: state.ownProfile.data?.display_name || profile.name || 'Learner',
      role: career.title,
      ready: readiness.ready,
      total: readiness.total,
      skills,
      url: handle ? profileUrl(handle).replace(/^https?:\/\//, '') : `${location.host}${getBase()}`,
    });
    track('card_downloaded', { detail: `${career.id}:${readiness.ready}` });
  } catch {
    toast('Couldn’t create the image in this browser');
  }
}

async function copyText(text, done) {
  try {
    await navigator.clipboard.writeText(text);
    toast(done || 'Copied');
  } catch {
    window.prompt('Copy this:', text);
  }
}

/** Call an Edge Function and surface the function's own error message (e.g. the monthly limit). */
async function invokeFunction(name, body) {
  const { data, error } = await cloud.functions.invoke(name, { body });
  if (error) {
    let message = '';
    try {
      message = (await error.context?.json())?.error || '';
    } catch {
      // The response had no JSON body.
    }
    throw new Error(message || 'The service is unavailable. Try again later.');
  }
  if (data?.error) throw new Error(data.error);
  return data || {};
}

let pendingImport = null;

async function handleAuthEvent(event, session) {
  const user = session?.user || null;
  if (!user) {
    const wasSignedIn = Boolean(state.user);
    state.user = null;
    state.authPending = false;
    if (wasSignedIn || event === 'SIGNED_OUT') {
      endSession();
      Object.assign(state, { syncStatus: 'idle', advisorAnswer: '', advisorQuestion: '' });
      closeModal({ restoreFocus: false });
      if (location.pathname !== getBase() || location.hash) history.replaceState(null, '', pageHref('home'));
    }
    if (state.page === 'auth-callback') {
      toast('That sign-in link is invalid or has expired. Please sign in again.');
      history.replaceState(null, '', pageHref('home'));
    }
    render();
    loadRemote();
    return;
  }
  if (state.user?.id === user.id) {
    state.user = user; // token refresh or profile update
    return;
  }
  state.user = user;
  state.authPending = true;
  render();
  const result = await startSession(user);
  if (state.user?.id !== user.id) return;
  state.authPending = false;
  if (result.status === 'needs-import') {
    pendingImport = result;
    openModal(importDialog(user.email, result.profile, result.progress), { dismissible: false });
  } else if (result.status === 'error') {
    toast('Could not load your cloud progress. Showing this device’s copy for now.');
  }
  if (['home', 'auth-callback'].includes(state.page)) history.replaceState(null, '', pageHref('dashboard'));
  render();
  loadRemote();
}

async function finishImport(useLocal) {
  const pending = pendingImport;
  if (!pending || !state.user) return;
  document.querySelectorAll('.import-actions button').forEach((button) => (button.disabled = true));
  const profile = useLocal ? pending.profile : { name: displayName(state.user) };
  const progress = useLocal ? pending.progress : emptyProgress();
  const synced = await createAccountState(profile, progress);
  pendingImport = null;
  closeModal({ restoreFocus: false });
  render();
  if (!synced) toast('Saved on this device. Cloud sync will retry shortly.');
  else toast(useLocal ? 'Local progress imported and synced' : 'Clean account is ready');
}

async function signOut() {
  if (!cloud) return;
  const synced = await flush();
  if (!synced && store.readSyncMeta().dirty && !confirm('Some changes have not reached the cloud yet and will be lost if you sign out now. Sign out anyway?')) return;
  const { error } = await cloud.auth.signOut();
  if (error) await cloud.auth.signOut({ scope: 'local' });
}

/** A short message for screen readers, in a live region that stays on the page across renders. */
function announce(message) {
  const region = document.getElementById('sr-status');
  if (!region) return;
  region.textContent = '';
  requestAnimationFrame(() => (region.textContent = message));
}

/** The landing readiness check: save the visitor's ticks as real progress and open their overview. */
function saveDemo() {
  const demo = demoState();
  const { career, known } = demoCounts(demo);
  if (!known) return;
  store.updateProgress((progress) => applyDemo(progress, demo));
  store.updateProfile((profile) => ({ ...profile, name: profile?.name || 'Learner', targetCareer: career.id }));
  track('demo_saved', { detail: `${career.id}:${known}` });
  state.demo = null;
  navigate(pageHref('dashboard'));
  toast('Saved in this browser. Attach proof to a skill to count it toward readiness.');
}

/* ---------- Events ---------- */

function openAuth(mode) {
  state.authMode = mode;
  if (mode === 'sign_up') track('sign_up_opened', { page: state.page });
  openModal(authDialog(mode));
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

document.addEventListener('click', (event) => {
  const element = event.target.closest('button, a');
  if (!element) return;
  lastControl = focusSelector(element);
  if (element.dataset.authMode) {
    openAuth(element.dataset.authMode);
    return;
  }
  const { action } = element.dataset;
  switch (action) {
    case 'auth':
      openAuth(element.dataset.mode || 'sign_up');
      break;
    case 'close':
      closeModal();
      break;
    case 'scroll-to':
      document.getElementById(element.dataset.target)?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' });
      break;
    case 'skip':
      document.getElementById('main')?.focus();
      break;
    case 'menu': {
      const open = document.getElementById('sidebar')?.classList.toggle('open');
      element.setAttribute('aria-expanded', String(Boolean(open)));
      break;
    }
    case 'signout':
      signOut();
      break;
    case 'map-view':
      state.mapView = element.dataset.view === 'list' ? 'list' : 'map';
      render();
      break;
    case 'jump-stage':
      // Move along the map in place, keeping filters; a modified click still opens the link.
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) break;
      event.preventDefault();
      jumpTo(element.dataset.stage);
      break;
    case 'toggle-tier': {
      const tier = element.dataset.tier;
      const tiers = state.mapTiers.includes(tier) ? state.mapTiers.filter((item) => item !== tier) : [...state.mapTiers, tier];
      state.mapTiers = ['core', 'recommended', 'optional'].filter((item) => tiers.includes(item));
      render();
      break;
    }
    case 'set-career':
      store.updateProfile((profile) => ({ ...profile, targetCareer: element.dataset.targetCareer }));
      track('career_set', { detail: element.dataset.targetCareer });
      render();
      toast('Target career saved');
      break;
    case 'save-idea':
    case 'remove-idea': {
      const id = element.dataset.idea;
      store.updateProgress((progress) => {
        progress.savedIdeas = action === 'save-idea' ? [...new Set([...progress.savedIdeas, id])] : progress.savedIdeas.filter((item) => item !== id);
      });
      if (action === 'save-idea') track('idea_saved', { detail: id });
      render();
      break;
    }
    case 'stats-days':
      state.stats = { ...state.stats, days: Number(element.dataset.days) || 30 };
      loadStats();
      break;
    case 'demo-career': {
      const demo = demoState();
      if (demo.career === element.dataset.career) break;
      demo.from = demoCounts(demo).percent;
      demo.career = element.dataset.career;
      demo.justToggled = null;
      render();
      const counts = demoCounts(demo);
      announce(`${counts.career.title}: you use ${counts.known} of ${counts.total} must-haves.`);
      break;
    }
    case 'demo-toggle': {
      const demo = demoState();
      const name = element.dataset.skill;
      demo.from = demoCounts(demo).percent;
      const ticked = !demo.known.includes(name);
      demo.known = ticked ? [...demo.known, name] : demo.known.filter((item) => item !== name);
      demo.justToggled = name;
      if (!demo.started) {
        demo.started = true;
        track('demo_started', { detail: demo.career });
      }
      render();
      const counts = demoCounts(demo);
      announce(`${demoLabel(name)} ${ticked ? 'ticked' : 'unticked'}. You use ${counts.known} of ${counts.total}. Proven: 0.`);
      break;
    }
    case 'demo-pick': {
      const demo = demoState();
      demo.picks = { ...demo.picks, [element.dataset.group]: element.dataset.member };
      demo.justToggled = null;
      demo.from = demoCounts(demo).percent;
      render();
      announce(`${element.dataset.member} chosen.`);
      break;
    }
    case 'demo-save':
      saveDemo();
      break;
    case 'set-goal': {
      const goal = Number(element.dataset.goal) || 0;
      store.updateProfile((profile) => ({ ...profile, weeklyGoal: goal }));
      if (goal) track('goal_set', { detail: String(goal) });
      render();
      announce(goal ? `Weekly goal set to ${goal} ${goal === 1 ? 'step' : 'steps'}` : 'Weekly goal turned off');
      break;
    }
    case 'pause-week': {
      const paused = element.dataset.paused === 'true';
      store.updateProgress((progress) => setWeekPaused(progress, paused));
      render();
      announce(paused ? 'This week is paused' : 'This week is resumed');
      break;
    }
    case 'download-card':
      saveProgressCard();
      break;
    case 'copy-text':
      copyText(element.dataset.text, element.dataset.done);
      break;
    case 'unpublish-profile':
      unpublishProfile();
      break;
    case 'reset': {
      const where = state.user ? 'on every device signed in to this account' : 'in this browser';
      if (!confirm(`Clear all learning progress, project records, saved ideas and job analyses ${where}?`)) break;
      store.updateProgress(() => ({ ...emptyProgress(), resetAt: Date.now() }));
      render();
      toast('Progress cleared');
      break;
    }
    case 'delete-account':
      if (state.user) openModal(deleteAccountDialog(state.user.email));
      break;
    case 'import-local':
      finishImport(true);
      break;
    case 'fresh-account':
      finishImport(false);
      break;
    default:
      break;
  }
  if (!action && element.tagName === 'A') followLink(event, element);
});

document.addEventListener('change', (event) => {
  if (event.target.matches('[data-change="career"]')) {
    const targetCareer = event.target.value;
    store.updateProfile((profile) => ({ ...profile, targetCareer }));
    track('career_set', { detail: targetCareer });
    render();
  }
});

const showFormError = (id, message) => {
  const box = document.getElementById(id);
  if (!box) return;
  box.textContent = message;
  box.hidden = !message;
};

async function submitAuth(form) {
  const data = new FormData(form);
  const name = String(data.get('name') || '').trim() || 'Learner';
  if (!cloud) {
    store.updateProfile((profile) => ({ ...profile, name }));
    track('local_start');
    closeModal({ restoreFocus: false });
    history.replaceState(null, '', pageHref('dashboard'));
    render();
    toast(`Your learning space is ready, ${name.split(' ')[0]}`);
    return;
  }
  const email = String(data.get('email') || '').trim();
  const password = String(data.get('password') || '');
  const submit = form.querySelector('[type="submit"]');
  submit.disabled = true;
  showFormError('auth-error', '');
  try {
    if (state.authMode === 'sign_in') {
      const { error } = await cloud.auth.signInWithPassword({ email, password });
      if (error) throw error;
      track('sign_in');
      closeModal({ restoreFocus: false });
      toast('Signed in. Loading your progress…');
    } else {
      const { data: result, error } = await cloud.auth.signUp({
        email,
        password,
        options: { data: { full_name: name }, emailRedirectTo: `${location.origin}${getBase()}` },
      });
      if (error) throw error;
      track('sign_up', { detail: result.session ? 'signed in' : 'confirm email' });
      closeModal({ restoreFocus: false });
      toast(result.session ? 'Account created' : 'Check your email to confirm the account, then sign in');
    }
  } catch (error) {
    showFormError('auth-error', error.message || 'Could not reach the sign-in service. Try again.');
    submit.disabled = false;
  }
}

/** Accept an empty value or a full http(s) URL. Returns null when invalid. */
function linkField(data, name) {
  const value = String(data.get(name) || '').trim();
  if (!value) return '';
  return safeHttpUrl(value) || null;
}

/**
 * Check new GitHub links with GitHub before saving them as evidence. Links that did not change
 * since the last save are not checked again. Resolves to { ok: false } when a link is not
 * acceptable (the reason is shown and the save stops), otherwise to { ok: true, note }, where
 * the note says a link could not be verified because GitHub did not answer.
 */
async function verifyGitHubLinks(form, links) {
  const submit = form.querySelector('[type="submit"]');
  submit.disabled = true;
  submit.setAttribute('aria-busy', 'true');
  try {
    let note = '';
    for (const link of links.filter(Boolean)) {
      const result = await checkGitHubEvidence(link);
      if (result.ok === false) {
        track('evidence_rejected');
        toast(result.message);
        return { ok: false };
      }
      if (result.ok === null) note = result.message;
    }
    return { ok: true, note };
  } finally {
    submit.disabled = false;
    submit.removeAttribute('aria-busy');
  }
}

const savedMessage = (what, note) => `${what} ${state.user ? 'saved and syncing' : 'saved in this browser'}${note ? `. ${note}` : ''}`;

async function submitSkill(form) {
  const data = new FormData(form);
  const evidence = linkField(data, 'evidence');
  if (evidence === null) return toast('Evidence must be a full https:// link');
  const name = form.dataset.name;
  const status = String(data.get('status') || 'exploring');
  const stored = store.getProgress().skills[name];
  const check = await verifyGitHubLinks(form, [evidence !== stored?.evidence && evidence]);
  if (!check.ok) return;
  const previous = store.getProgress().skills[name]?.status || 'not_started';
  store.updateProgress((progress) => {
    const before = progress.skills[name];
    progress.skills[name] = { status, evidence, notes: String(data.get('notes') || '').trim().slice(0, 2000) };
    if (isSkillStep(STATUS_RANK, before, progress.skills[name])) recordStep(progress);
  });
  // The earned patch stitches on from where the ring was, not from empty.
  if (status === 'demonstrated' && previous !== 'demonstrated') state.justEarned = { name, from: previous };
  track('skill_saved', { page: name, detail: `${status}${evidence ? '+evidence' : ''}` });
  render();
  toast(savedMessage('Skill progress', check.note));
}

async function submitProject(form) {
  const data = new FormData(form);
  const repository = linkField(data, 'repository');
  const deployment = linkField(data, 'deployment');
  if (repository === null || deployment === null) return toast('Links must be full https:// addresses');
  const id = form.dataset.projectId;
  const stored = store.getProgress().projects[id];
  const check = await verifyGitHubLinks(form, [repository !== stored?.repository && repository, deployment !== stored?.deployment && deployment]);
  if (!check.ok) return;
  store.updateProgress((progress) => {
    const before = progress.projects[id];
    progress.projects[id] = { status: String(data.get('status')), repository, deployment, reflection: String(data.get('reflection') || '').trim().slice(0, 2000) };
    if (isProjectStep(before, progress.projects[id])) recordStep(progress);
  });
  track('project_saved', { page: id, detail: `${String(data.get('status'))}${repository || deployment ? '+evidence' : ''}` });
  render();
  toast(savedMessage('Project record', check.note));
}

function submitJob(form) {
  const data = new FormData(form);
  const analysis = {
    title: String(data.get('title') || 'Role description').trim().slice(0, 120),
    source: safeHttpUrl(String(data.get('source') || '')),
    retrieved: String(data.get('retrieved') || '').slice(0, 10),
    skills: matchJobSkills(String(data.get('description') || ''), technologies),
  };
  store.updateProgress((progress) => {
    progress.jobAnalyses = [analysis, ...progress.jobAnalyses].slice(0, 5);
  });
  track('job_analysis', { detail: `${analysis.skills.length} skills matched` });
  render();
  toast('Role requirements mapped. Verify the original posting.');
}

async function submitAdvisor(form) {
  if (!cloud || !state.user) return toast('Sign in to use the AI advisor');
  const message = String(new FormData(form).get('message') || '').trim();
  Object.assign(state, { advisorQuestion: message, advisorLoading: true, advisorAnswer: '' });
  render();
  try {
    const data = await invokeFunction('roadmap-advisor', { message, context: advisorContext() });
    state.advisorAnswer = data.answer || 'The advisor returned no text.';
    track('advisor_asked', { detail: 'answered' });
  } catch (error) {
    track('advisor_asked', { detail: 'failed' });
    toast(error.message);
  } finally {
    state.advisorLoading = false;
    render();
  }
}

async function submitDelete(form) {
  if (new FormData(form).get('confirm') !== 'DELETE' || !state.user) return;
  const submit = form.querySelector('[type="submit"]');
  submit.disabled = true;
  showFormError('delete-error', '');
  try {
    await invokeFunction('delete-account', { confirm: 'DELETE' });
  } catch (error) {
    showFormError('delete-error', error.message);
    submit.disabled = false;
    return;
  }
  track('account_deleted');
  closeModal({ restoreFocus: false });
  await cloud.auth.signOut({ scope: 'local' });
  toast('Your account and saved data were deleted');
}

document.addEventListener('submit', (event) => {
  const form = event.target;
  const handlers = {
    'auth-form': submitAuth,
    'delete-form': submitDelete,
  };
  const formHandlers = { skill: submitSkill, project: submitProject, job: submitJob, advisor: submitAdvisor, 'public-profile': submitPublicProfile };
  const handler = handlers[form.id] || formHandlers[form.dataset.form];
  if (!handler) return;
  event.preventDefault();
  lastControl = focusSelector(event.submitter || form.querySelector('[type="submit"]'));
  handler(form);
});

// On the roadmap map, arrow keys move between technologies in roadmap order (Tab still works too).
document.addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const current = event.target instanceof Element ? event.target.closest('.map .node-link, .map .group-head a') : null;
  if (!current) return;
  const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, Home: 'first', End: 'last' };
  const move = keys[event.key];
  if (!move) return;
  const links = [...app.querySelectorAll('.map .node-link, .map .group-head a')].filter((link) => !link.closest('[hidden]'));
  const index = links.indexOf(current);
  const target = move === 'first' ? links[0] : move === 'last' ? links.at(-1) : links[index + move];
  if (!target) return;
  event.preventDefault();
  target.focus();
  target.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
});

// Remember which keepable <details> sections are open, so a re-render doesn't close them.
document.addEventListener('toggle', (event) => {
  const key = event.target instanceof HTMLDetailsElement ? event.target.dataset.keep : null;
  if (!key) return;
  if (event.target.open) state.openDetails.add(key);
  else state.openDetails.delete(key);
}, true);

window.addEventListener('popstate', onRouteChange);
// An old #route link pasted into the address bar, or a Supabase auth redirect, arrives as a hash change.
window.addEventListener('hashchange', () => {
  upgradeLegacyHash();
  onRouteChange();
});

/* ---------- Boot ---------- */

configureSync({
  onStatus(status) {
    state.syncStatus = status;
    updateSyncLabel();
  },
  onMerged() {
    toast('Merged changes from another device');
  },
});

store.onChange((source) => {
  if (source !== 'local') renderIfIdle();
});

upgradeLegacyHash();
handleAuthCallbackHash();
applyRoute();
markExplored();
trackPageView();
render();
loadPublicProfile();
if (!navigator.userAgent.includes('DevPathPrerender')) {
  measureVitals();
  // Offline support and installing as an app. Not on local hosts, where a cached copy would hide edits.
  if ('serviceWorker' in navigator && !LOCAL_HOSTS.includes(location.hostname)) {
    window.addEventListener('load', () => navigator.serviceWorker.register(`${getBase()}sw.js`, { scope: getBase() }).catch(() => {}));
  }
}

if (cloud) {
  state.authPending = true;
  // Supabase recommends not awaiting other Supabase calls inside this callback, so defer the work.
  cloud.auth.onAuthStateChange((event, session) => {
    setTimeout(() => handleAuthEvent(event, session), 0);
  });
}
