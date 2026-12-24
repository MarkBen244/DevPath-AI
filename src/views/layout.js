// Shared page chrome: brand, the sash (sidebar), top bar, and small helpers used by several views.
import { careers, projects, technologies } from '../data.js';
import { esc, pageHref, techHref } from '../lib/html.js';
import { currentTech } from '../lib/progress.js';
import { state } from '../state.js';
import * as store from '../store.js';
import { cloud } from '../sync.js';
import { icon, logoMark } from './patch.js';

/** The logo link. A function, because page URLs depend on the base path set at start-up. */
export const brand = () => `<a class="brand" href="${pageHref('home')}">${logoMark()}<span class="brand-word">DevPath</span></a>`;

export const PAGE_TITLES = {
  dashboard: 'Overview',
  roadmap: 'Roadmap',
  technologies: 'Technologies',
  careers: 'Career paths',
  projects: 'Projects',
  advisor: 'Roadmap advisor',
  'job-analysis': 'Job analysis',
  innovation: 'Innovation explorer',
  progress: 'My progress',
  readiness: 'Role readiness',
  stats: 'Usage stats',
  'not-found': 'Page not found',
  u: 'Public profile',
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
  if (!state.user) return 'Saved in this browser';
  return { pending: 'Saving…', error: 'Sync paused · saved locally', synced: 'Synced' }[state.syncStatus] || 'Account connected';
}

function navItem(page, label, iconName) {
  const current = state.page === page || NAV_PARENT[state.page] === page;
  return `<a class="nav-item ${current ? 'active' : ''}" href="${pageHref(page)}" ${current ? 'aria-current="page"' : ''}>${icon(iconName)}<span>${label}</span></a>`;
}

function sidebar() {
  const name = store.getProfile()?.name || state.user?.user_metadata?.full_name || 'Learner';
  return `<aside class="sash" id="sidebar">
    <div class="sash-top">${brand()}</div>
    <nav class="sash-nav" aria-label="Main">
      <p class="nav-caption">Learn</p>
      ${navItem('dashboard', 'Overview', 'overview')}${navItem('roadmap', 'Roadmap', 'roadmap')}${navItem('technologies', 'Technologies', 'technologies')}${navItem('projects', 'Projects', 'projects')}
      <p class="nav-caption">Career</p>
      ${navItem('careers', 'Career paths', 'careers')}${navItem('readiness', 'Role readiness', 'readiness')}${navItem('job-analysis', 'Job analysis', 'jobs')}${navItem('advisor', 'Roadmap advisor', 'advisor')}
      <p class="nav-caption">More</p>
      ${navItem('innovation', 'Innovation explorer', 'innovation')}${navItem('progress', 'My progress', 'progress')}
    </nav>
    <div class="sash-bottom">
      <div class="avatar" aria-hidden="true">${esc(name.slice(0, 1).toUpperCase())}</div>
      <div class="user-meta"><strong>${esc(name)}</strong><small id="sync-status" class="sync-${esc(state.syncStatus)}">${syncLabel()}</small></div>
      ${state.user ? `<button class="icon-btn on-sash" data-action="signout" aria-label="Sign out" title="Sign out">${icon('signout')}</button>` : ''}
    </div>
  </aside>`;
}

export function frame(content) {
  const next = currentTech(store.getProgress(), technologies);
  return `<button class="skip-link" data-action="skip">Skip to content</button>
  <div class="app-frame">${sidebar()}
    <div class="main-area">
      <header class="app-top">
        <div class="crumbs">
          <button class="icon-btn mobile-menu" data-action="menu" aria-label="Open menu" aria-controls="sidebar" aria-expanded="false">${icon('menu')}</button>
          <a class="crumb-home" href="${pageHref('dashboard')}">DevPath</a><span class="crumb-sep" aria-hidden="true">/</span><span class="crumb-current" aria-current="page">${esc(pageTitle())}</span>
        </div>
        <a class="continue-link" href="${techHref(next)}"><span class="continue-label">Next step</span><strong>${esc(next)}</strong>${icon('arrow', 16)}</a>
      </header>
      <main id="main" tabindex="-1">${content}</main>
    </div>
  </div>`;
}

/** Shared page header: h1, intro, and optional content on the right. */
export const pageHeader = (title, intro, aside = '') =>
  `<div class="page-head"><div class="page-head-text"><h1>${title}</h1>${intro ? `<p class="lede">${intro}</p>` : ''}</div>${aside ? `<div class="page-head-aside">${aside}</div>` : ''}</div>`;

/** A back link with an icon. */
export const backLink = (href, label) => `<a class="back-link" href="${href}">${icon('back', 16)}${label}</a>`;

/** Shown for a URL that matches no page (GitHub Pages serves it from 404.html with a 404 status). */
export function notFoundPage() {
  return frame(`<div class="content">
    ${pageHeader('Page not found', 'This address isn’t part of DevPath. It may have been mistyped, or the page may have moved.')}
    <div class="button-row"><a class="primary-btn" href="${pageHref('roadmap')}">Open the roadmap${icon('arrow', 16)}</a><a class="outline-btn" href="${pageHref('technologies')}">Browse all technologies</a></div>
  </div>`);
}
