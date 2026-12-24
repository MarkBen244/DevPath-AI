// Title and description for every page. The app sets the title as you navigate; the build
// writes both into each pre-rendered page, so search results and the open tab always agree.
import { careers, projects, technologies } from '../data.js';

const SITE = 'DevPath';
const DEFAULT_DESCRIPTION =
  'A free DevOps roadmap for students and beginners: 68 technologies in 12 stages, with job readiness that only counts skills you prove with real work.';

/** Cut text to at most max characters at a word boundary, ending with an ellipsis when cut. */
export function clip(text, max = 155) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).replace(/[\s,.;:]+\S*$/, '')}…`;
}

const sentence = (text) => (/[.!?]$/.test(text) ? text : `${text}.`);

const PAGES = {
  home: { title: `${SITE} · earn every skill on the way to DevOps`, description: DEFAULT_DESCRIPTION },
  roadmap: {
    title: `The DevOps roadmap: 68 technologies in 12 stages · ${SITE}`,
    description: 'An interactive DevOps roadmap from Linux and networking to containers, cloud, infrastructure as code and observability. See what each topic builds on.',
  },
  technologies: {
    title: `All 68 DevOps technologies, by stage · ${SITE}`,
    description: 'Every technology on the DevOps roadmap, sorted into must-have, good to have and optional, with what to learn and why it matters.',
  },
  careers: {
    title: `DevOps, Cloud and SRE career paths · ${SITE}`,
    description: 'Compare the DevOps Engineer, Cloud Engineer and Site Reliability Engineer paths: what each role does and the core skills it expects.',
  },
  projects: {
    title: `DevOps portfolio projects that prove your skills · ${SITE}`,
    description: 'Hands-on DevOps projects, from a hardened Linux server to a delivery pipeline and infrastructure as code, that turn skills into evidence.',
  },
  dashboard: { title: `Overview · ${SITE}` },
  progress: { title: `My progress · ${SITE}` },
  readiness: { title: `Role readiness · ${SITE}` },
  advisor: { title: `Roadmap advisor · ${SITE}` },
  'job-analysis': { title: `Job analysis · ${SITE}` },
  innovation: { title: `Innovation explorer · ${SITE}` },
  stats: { title: `Usage stats · ${SITE}` },
  'not-found': { title: `Page not found · ${SITE}` },
  u: { title: `Public profile · ${SITE}`, description: 'A DevOps learner’s proven skills on DevPath, each linked to the work that proves it.' },
  'auth-callback': { title: `Finishing sign-in · ${SITE}` },
};

/**
 * { title, description, indexable, crumbs } for a route from parseRoute(). crumbs is the
 * breadcrumb trail as [label, page] pairs, used for structured data.
 */
export function pageMeta(route) {
  if (route.page === 'tech') {
    const tech = technologies.find((item) => item.name === route.tech);
    if (tech) {
      return {
        title: `${tech.name} for DevOps: what to learn and how to prove it · ${SITE}`,
        description: clip(`${sentence(tech.summary)} What to learn, and two small projects that prove your ${tech.name} skills to an employer.`),
        indexable: true,
        crumbs: [['Technologies', 'technologies'], [tech.name, null]],
      };
    }
  }
  if (route.page === 'career') {
    const career = careers.find((item) => item.id === route.career);
    if (career) {
      return {
        title: `${career.title} roadmap: the skills you need · ${SITE}`,
        description: clip(`${sentence(career.summary)} See the ${career.requirements.length} core requirements and the projects that prove them.`),
        indexable: true,
        crumbs: [['Career paths', 'careers'], [career.title, null]],
      };
    }
  }
  if (route.page === 'project') {
    const project = projects.find((item) => item.id === route.project);
    if (project) {
      return {
        title: `${project.title}: a DevOps portfolio project · ${SITE}`,
        description: clip(`${sentence(project.problem)} Uses ${project.technologies.slice(0, 4).join(', ')}.`),
        indexable: true,
        crumbs: [['Projects', 'projects'], [project.title, null]],
      };
    }
  }
  const shown = route.page === 'u' && route.publicProfile?.status === 'ready' ? route.publicProfile.data : null;
  if (shown) return { title: `${shown.name} (@${shown.handle}): proven DevOps skills · ${SITE}`, description: PAGES.u.description, indexable: false, crumbs: [] };
  const page = PAGES[route.page] || PAGES['not-found'];
  const indexable = ['home', 'roadmap', 'technologies', 'careers', 'projects'].includes(route.page);
  const label = { roadmap: 'Roadmap', technologies: 'Technologies', careers: 'Career paths', projects: 'Projects' }[route.page];
  return {
    title: page.title,
    description: page.description || DEFAULT_DESCRIPTION,
    indexable,
    crumbs: label ? [[label, null]] : [],
  };
}
