// URLs for every page. Pages live at real paths under the site's base (on GitHub Pages
// "/DevPath-AI/", locally "/"), such as /DevPath-AI/tech/docker/, so each one can be indexed,
// previewed and pre-rendered. Older #hash links (#tech/Docker) are converted to these paths.
import { careers, projects, technologies } from '../data.js';

let base = '/';

/** Set the path the site is served from. It always starts and ends with "/". */
export function setBase(path) {
  const clean = `/${String(path || '').replace(/^\/+|\/+$/g, '')}/`;
  base = clean === '//' ? '/' : clean;
}

export const getBase = () => base;

const techById = new Map(technologies.map((tech) => [tech.id, tech]));
const techByName = new Map(technologies.map((tech) => [tech.name, tech]));
const projectIds = new Set(projects.map((project) => project.id));
const careerIds = new Set(careers.map((career) => career.id));

/** Pages with a fixed path. "home" is the site root. */
export const STATIC_PAGES = ['dashboard', 'roadmap', 'technologies', 'progress', 'careers', 'projects', 'readiness', 'advisor', 'job-analysis', 'innovation', 'stats', 'u'];

export const pageHref = (page) => (page === 'home' ? base : `${base}${page}/`);

/** A technology's page. Accepts its name (as stored in progress) or its id. */
export function techHref(nameOrId) {
  const tech = techByName.get(nameOrId) || techById.get(nameOrId);
  return `${base}tech/${encodeURIComponent(tech ? tech.id : nameOrId)}/`;
}

export const projectHref = (id) => `${base}project/${encodeURIComponent(id)}/`;
export const careerHref = (id) => `${base}career/${encodeURIComponent(id)}/`;
/** A technology's or stage's position on the roadmap map. */
export const mapHref = (id) => `${base}roadmap/?focus=${encodeURIComponent(id)}`;

const decode = (value) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

/**
 * What a URL shows: { page, tech, project, career, mapFocus, handle }. tech is the technology's name, as the
 * rest of the app uses it. A path that matches nothing is page "not-found"; one outside the base is
 * treated as the home page (it can only happen on a misconfigured host).
 */
export function parseRoute(pathname, search = '') {
  const route = { page: 'home', tech: null, project: null, career: null, mapFocus: null, handle: null };
  if (!pathname.startsWith(base) && `${pathname}/` !== base) return route;
  const parts = pathname.slice(base.length).split('/').filter(Boolean).map(decode);
  if (parts.length === 0) return route;
  const [first, second, ...rest] = parts;
  if (rest.length) return { ...route, page: 'not-found' };
  if (first === 'tech' && second) {
    const tech = techById.get(second) || techByName.get(second);
    return tech ? { ...route, page: 'tech', tech: tech.name } : { ...route, page: 'not-found' };
  }
  if (first === 'project' && second) return projectIds.has(second) ? { ...route, page: 'project', project: second } : { ...route, page: 'not-found' };
  if (first === 'career' && second) return careerIds.has(second) ? { ...route, page: 'career', career: second } : { ...route, page: 'not-found' };
  if (second || !STATIC_PAGES.includes(first)) return { ...route, page: 'not-found' };
  if (first === 'roadmap') {
    const focus = new URLSearchParams(search).get('focus');
    return { ...route, page: 'roadmap', mapFocus: focus ? focus.slice(0, 80) : null };
  }
  if (first === 'u') return { ...route, page: 'u', handle: (new URLSearchParams(search).get('h') || '').trim().toLowerCase().slice(0, 30) || null };
  return { ...route, page: first };
}

/** The path for an old-style hash route such as "#tech/Git%20%26%20GitHub", or null if it is not one. */
export function legacyHashPath(hash) {
  const raw = String(hash || '').replace(/^#/, '');
  if (!raw || /(^|&)(access_token|error|error_description|refresh_token|type)=/.test(raw)) return null;
  const slash = raw.indexOf('/');
  const head = slash === -1 ? raw : raw.slice(0, slash);
  const tail = slash === -1 ? '' : decode(raw.slice(slash + 1));
  if (head === 'home' && !tail) return pageHref('home');
  if (head === 'tech' && tail) return techHref(tail);
  if (head === 'project' && tail) return projectHref(tail);
  if (head === 'career' && tail) return careerHref(tail);
  if (head === 'roadmap' && tail) return mapHref(tail);
  if (!tail && STATIC_PAGES.includes(head)) return pageHref(head);
  return null;
}

/** Every page worth a search result, for the sitemap and the pre-renderer. */
export function publicPaths() {
  return [
    pageHref('home'),
    pageHref('roadmap'),
    pageHref('technologies'),
    ...technologies.map((tech) => techHref(tech.id)),
    pageHref('careers'),
    ...careers.map((career) => careerHref(career.id)),
    pageHref('projects'),
    ...projects.map((project) => projectHref(project.id)),
  ];
}
