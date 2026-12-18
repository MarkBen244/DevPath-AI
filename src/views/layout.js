// Shared page chrome: brand, sidebar, top bar, and small helpers used by several views.
import { careers, projects } from '../data.js';
import { esc } from '../lib/html.js';
import { state } from '../state.js';
import * as store from '../store.js';
import { cloud } from '../sync.js';

export const brand = `<a class="brand" href="#home"><span class="brand-mark" aria-hidden="true">d.</span> devpath</a>`;

export const PAGE_TITLES = {
  dashboard: 'Overview',
  roadmap: 'Learning roadmap',
  technologies: 'Technologies',
  careers: 'Career paths',
  projects: 'Projects',
  advisor: 'Roadmap advisor',
  'job-analysis': 'Job analysis',
  innovation: 'Innovation explorer',
  progress: 'My progress',
  readiness: 'Role readiness',
};

/** Which sidebar item to highlight for detail pages. */
const NAV_PARENT = { tech: 'technologies', career: 'careers', project: 'projects' };

export function pageTitle() {
  if (state.page === 'tech') return state.tech || 'Technology';
  if (state.page === 'career') return careers.find((item) => item.id === state.career)?.title || 'Career paths';
  if (state.page === 'project') return projects.find((item) => item.id === state.project)?.title || 'Projects';
  return PAGE_TITLES[state.page] || 'Overview';
}

/** The learner's chosen career, or the first one as a sensible default. */
export function targetCareer(profile = store.getProfile()) {
  return careers.find((item) => item.id === profile?.targetCareer) || careers[0];
}

export const signedIn = () => Boolean(cloud && state.user);

/** Honest description of where data lives right now. */
export const storageLabel = () => (signedIn() ? 'Synced to your account' : 'Saved in this browser');

export function syncLabel() {
  if (!state.user) return 'Local profile';
  return { pending: 'Saving…', error: 'Sync paused · saved locally', synced: 'Account synced' }[state.syncStatus] || 'Account connected';
}

function navItem(page, label, symbol) {
  const current = state.page === page || NAV_PARENT[state.page] === page;
  return `<a class="nav-btn ${current ? 'active' : ''}" href="#${page}" ${current ? 'aria-current="page"' : ''}><span class="nav-ico" aria-hidden="true">${symbol}</span>${label}</a>`;
}

function sidebar() {
  const name = store.getProfile()?.name || state.user?.user_metadata?.full_name || 'Learner';
  return `<aside class="sidebar" id="sidebar">${brand}
    <nav aria-label="Main">
      <div class="nav-caption">Workspace</div>
      ${navItem('dashboard', 'Overview', '⌂')}${navItem('roadmap', 'Learning roadmap', '⌘')}${navItem('technologies', 'Technologies', '▤')}
      ${navItem('careers', 'Career paths', '↗')}${navItem('projects', 'Projects', '◇')}${navItem('advisor', 'Roadmap advisor', '✳')}
      ${navItem('job-analysis', 'Job analysis', '⌕')}${navItem('innovation', 'Innovation explorer', '◎')}
      <div class="nav-caption">Your development</div>
      ${navItem('progress', 'My progress', '◷')}${navItem('readiness', 'Role readiness', '◉')}
    </nav>
    <div class="side-bottom"><div class="user-chip">
      <div class="avatar" aria-hidden="true">${esc(name.slice(0, 1).toUpperCase())}</div>
      <div class="user-meta"><strong>${esc(name)}</strong><small id="sync-status" class="sync-${esc(state.syncStatus)}">${syncLabel()}</small></div>
      ${state.user ? '<button class="quiet-link" data-action="signout">Sign out</button>' : ''}
    </div></div>
  </aside>`;
}

export function frame(content) {
  return `<button class="skip-link" data-action="skip">Skip to content</button>
  <div class="app-frame">${sidebar()}
    <div class="main-area">
      <header class="app-top">
        <div class="breadcrumbs">
          <button class="mobile-menu" data-action="menu" aria-label="Open menu" aria-controls="sidebar" aria-expanded="false">☰</button>
          <b>DevPath</b><span class="crumb-sep" aria-hidden="true">/</span><span aria-current="page">${esc(pageTitle())}</span>
        </div>
        <div class="top-right"><div class="streak"><b aria-hidden="true">✳</b> Make a little progress today</div></div>
      </header>
      <main id="main" tabindex="-1">${content}</main>
    </div>
  </div>`;
}

/** Shared page header: eyebrow, h1, intro, and optional content on the right. */
export const pageHeader = (eyebrow, title, intro, aside = '') =>
  `<div class="welcome-row"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1>${intro ? `<p>${intro}</p>` : ''}</div>${aside}</div>`;
