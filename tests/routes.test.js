import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { technologies } from '../src/data.js';
import { careerHref, getBase, legacyHashPath, mapHref, pageHref, parseRoute, publicPaths, setBase, techHref } from '../src/lib/routes.js';

afterEach(() => setBase('/'));

describe('base path', () => {
  it('normalises to a leading and trailing slash', () => {
    for (const input of ['DevPath-AI', '/DevPath-AI', 'DevPath-AI/', '/DevPath-AI/']) {
      setBase(input);
      assert.equal(getBase(), '/DevPath-AI/');
    }
    setBase('');
    assert.equal(getBase(), '/');
  });

  it('prefixes every page URL', () => {
    setBase('/DevPath-AI/');
    assert.equal(pageHref('home'), '/DevPath-AI/');
    assert.equal(pageHref('roadmap'), '/DevPath-AI/roadmap/');
    assert.equal(techHref('Docker'), '/DevPath-AI/tech/docker/');
    assert.equal(careerHref('sre'), '/DevPath-AI/career/sre/');
    assert.equal(mapHref('stage-2'), '/DevPath-AI/roadmap/?focus=stage-2');
  });
});

describe('parseRoute', () => {
  it('reads every kind of page under the base', () => {
    setBase('/DevPath-AI/');
    assert.equal(parseRoute('/DevPath-AI/').page, 'home');
    assert.equal(parseRoute('/DevPath-AI').page, 'home');
    assert.deepEqual(parseRoute('/DevPath-AI/tech/git-github/'), { page: 'tech', tech: 'Git & GitHub', project: null, career: null, mapFocus: null, handle: null });
    assert.equal(parseRoute('/DevPath-AI/career/devops/').career, 'devops');
    assert.equal(parseRoute('/DevPath-AI/project/linux-server/').project, 'linux-server');
    assert.equal(parseRoute('/DevPath-AI/job-analysis/').page, 'job-analysis');
    assert.equal(parseRoute('/DevPath-AI/stats').page, 'stats');
  });

  it('reads a public profile handle, lower-cased', () => {
    const route = parseRoute('/u/', '?h=Mark-Ben');
    assert.equal(route.page, 'u');
    assert.equal(route.handle, 'mark-ben');
    assert.equal(parseRoute('/u/').handle, null);
  });

  it('reads the map focus from the query string', () => {
    const route = parseRoute('/roadmap/', '?focus=docker&utm_source=linkedin');
    assert.equal(route.page, 'roadmap');
    assert.equal(route.mapFocus, 'docker');
    assert.equal(parseRoute('/roadmap/').mapFocus, null);
  });

  it('keeps UTM tags on the home page', () => {
    assert.equal(parseRoute('/', '?utm_source=linkedin').page, 'home');
  });

  it('marks unknown pages, ids and extra segments as not found', () => {
    for (const path of ['/nope/', '/tech/not-a-thing/', '/career/astronaut/', '/project/x/', '/roadmap/extra/', '/tech/docker/extra/', '/tech/']) {
      assert.equal(parseRoute(path).page, 'not-found', path);
    }
  });

  it('round-trips every technology', () => {
    for (const tech of technologies) assert.equal(parseRoute(techHref(tech.name)).tech, tech.name);
  });
});

describe('legacyHashPath', () => {
  it('converts the old hash routes', () => {
    setBase('/DevPath-AI/');
    assert.equal(legacyHashPath('#tech/Git%20%26%20GitHub'), '/DevPath-AI/tech/git-github/');
    assert.equal(legacyHashPath('#roadmap/docker'), '/DevPath-AI/roadmap/?focus=docker');
    assert.equal(legacyHashPath('#career/sre'), '/DevPath-AI/career/sre/');
    assert.equal(legacyHashPath('#project/linux-server'), '/DevPath-AI/project/linux-server/');
    assert.equal(legacyHashPath('#dashboard'), '/DevPath-AI/dashboard/');
    assert.equal(legacyHashPath('#home'), '/DevPath-AI/');
  });

  it('leaves auth redirects, in-page anchors and empty hashes alone', () => {
    assert.equal(legacyHashPath('#access_token=abc&type=signup'), null);
    assert.equal(legacyHashPath('#error=access_denied&error_description=x'), null);
    assert.equal(legacyHashPath('#how'), null);
    assert.equal(legacyHashPath(''), null);
    assert.equal(legacyHashPath('#'), null);
  });
});

describe('publicPaths', () => {
  it('lists each indexable page once', () => {
    const paths = publicPaths();
    assert.equal(new Set(paths).size, paths.length);
    assert.ok(paths.length >= 80);
    for (const path of paths) assert.notEqual(parseRoute(path).page, 'not-found', path);
    assert.ok(!paths.some((path) => /dashboard|progress|stats|advisor/.test(path)), 'private pages are not public');
  });
});

describe('pageMeta', async () => {
  const { pageMeta, clip } = await import('../src/lib/meta.js');

  it('gives every public page a unique title and a snippet-length description', () => {
    const titles = new Set();
    for (const path of publicPaths()) {
      const meta = pageMeta(parseRoute(path));
      assert.ok(meta.indexable, path);
      assert.ok(meta.description.length >= 50 && meta.description.length <= 160, `${path}: ${meta.description.length} chars`);
      assert.ok(!titles.has(meta.title), `duplicate title ${meta.title}`);
      titles.add(meta.title);
    }
  });

  it('keeps private and unknown pages out of the index', () => {
    for (const page of ['dashboard', 'progress', 'stats', 'advisor', 'not-found']) assert.equal(pageMeta({ page }).indexable, false, page);
  });

  it('clips at a word boundary', () => {
    assert.equal(clip('one two three', 9), 'one two…');
    assert.equal(clip('short', 9), 'short');
  });
});

describe('how to prove it', async () => {
  const { proofFor, proofIdeas } = await import('../src/proof.js');
  it('gives every technology two builds and a reviewer check', () => {
    for (const tech of technologies) {
      const proof = proofFor(tech.name);
      assert.ok(proof, `${tech.name} has no proof ideas`);
      assert.equal(proof.builds.length, 2, tech.name);
      for (const text of [...proof.builds, proof.check]) assert.ok(text.length >= 20 && text.length <= 220, `${tech.name}: ${text.length} chars`);
    }
  });
  it('has no entries for names that are not on the roadmap', () => {
    const names = new Set(technologies.map((tech) => tech.name));
    for (const name of Object.keys(proofIdeas)) assert.ok(names.has(name), name);
  });
});

describe('public profiles', async () => {
  const { cleanHandle, profileProgress } = await import('../src/lib/profile-data.js');
  const { roleReadiness } = await import('../src/lib/progress.js');
  const { careers, projects } = await import('../src/data.js');
  it('accepts only the handles the database accepts', () => {
    assert.equal(cleanHandle(' Mark-Ben '), 'mark-ben');
    for (const bad of ['ab', '-mark', 'mark-', 'mark ben', 'märk', 'a'.repeat(31), '<script>']) assert.equal(cleanHandle(bad), '', bad);
  });
  it('rebuilds progress so readiness counts only linked work', () => {
    const career = careers[0];
    const [first] = career.requirements;
    const progress = profileProgress({ skills: [{ name: first, evidence: 'https://github.com/a/b' }], projects: [] });
    assert.equal(roleReadiness(progress, projects, career).ready, 1);
  });
});
