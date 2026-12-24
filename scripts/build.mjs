// Build the site for GitHub Pages into _site/: every public page pre-rendered as real HTML with its
// own title, description, canonical URL, link-preview tags and breadcrumbs, plus a sitemap and a 404
// page. No dependencies: pages are captured with a locally installed Chrome, Chromium or Edge
// (headless --dump-dom), running the real app against the dev server.
//
// Usage: npm run build        (env: SITE_ORIGIN, SITE_BASE, CHROME_PATH, OUT_DIR)
import { execFile, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { createServer } from 'node:net';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { esc } from '../src/lib/html.js';
import { pageMeta } from '../src/lib/meta.js';
import { STATIC_PAGES, getBase, pageHref, parseRoute, publicPaths, setBase } from '../src/lib/routes.js';
import { absolutizeAssets } from './html-paths.mjs';

const run = promisify(execFile);
const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const ORIGIN = (process.env.SITE_ORIGIN || 'https://markben244.github.io').replace(/\/+$/, '');
const OUT = resolve(root, process.env.OUT_DIR || '_site');
setBase(process.env.SITE_BASE || '/DevPath-AI/');
const BASE = getBase();
const CONCURRENCY = 4;

/** Files the site needs at runtime. Everything else in the repo stays out of the build. */
const SITE_FILES = ['styles.css', 'supabase-config.js', 'src', 'assets', 'manifest.webmanifest', 'sw.js'];

function findBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  ].filter(Boolean);
  const found = candidates.find((path) => existsSync(path));
  if (!found) throw new Error('No Chrome, Chromium or Edge found. Set CHROME_PATH.');
  return found;
}

const freePort = () =>
  new Promise((done, fail) => {
    const server = createServer().listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => done(port));
    });
    server.on('error', fail);
  });

/** Start the dev server on the source tree, under the production base path. */
async function startServer() {
  const port = await freePort();
  const child = spawn(process.execPath, [join(root, 'scripts', 'serve.js')], {
    env: { ...process.env, PORT: String(port), BASE_PATH: BASE, SITE_DIR: '' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  await new Promise((done, fail) => {
    child.stdout.on('data', (chunk) => String(chunk).includes('running') && done());
    child.on('exit', (code) => fail(new Error(`dev server exited with ${code}`)));
  });
  return { url: `http://127.0.0.1:${port}`, stop: () => child.kill() };
}

/** The DOM after the app has rendered the page, as an anonymous first-time visitor sees it. */
async function capture(browser, url, profile) {
  const args = [
    `--user-data-dir=${profile}`, // one profile per worker, or parallel browsers queue behind one another
    '--headless=new',
    '--incognito', // a first-time visitor: nothing stored from pages captured earlier in this lane
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--force-prefers-reduced-motion', // no entrance motion: the snapshot is the settled page
    '--window-size=1280,900',
    '--virtual-time-budget=3000',
    // Marks the snapshot browser so the app skips per-visitor actions (recording a page as explored).
    '--user-agent=Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 DevPathPrerender/1',
    '--dump-dom',
    url,
  ];
  if (process.platform === 'linux') args.unshift('--no-sandbox');
  const { stdout } = await run(browser, args, { maxBuffer: 32 * 1024 * 1024, timeout: 60_000 });
  return stdout;
}

/** The rendered contents of <div id="app">, cleaned of runtime-only state. */
function appMarkup(dom, url) {
  const start = dom.indexOf('<div id="app"');
  const end = dom.indexOf('<div id="modal-root"');
  if (start === -1 || end === -1) throw new Error(`${url}: app container not found`);
  let inner = dom.slice(dom.indexOf('>', start) + 1, end).replace(/\s*<\/div>\s*$/, '');
  if (!/<h1[\s>]/.test(inner)) throw new Error(`${url}: page rendered no heading`);
  // The map's thread layer is drawn from live layout; the app redraws it at the visitor's size.
  inner = inner.replace(/(<svg[^>]*class="map-threads"[^>]*>)[\s\S]*?(<\/svg>)/, '$1$2');
  inner = inner.replace(/\s(will-reveal|is-locating)\b/g, '');
  return inner;
}

const setMeta = (html, selector, value) => {
  const pattern = new RegExp(`(<meta ${selector} content=")[^"]*(")`);
  if (!pattern.test(html)) throw new Error(`template is missing <meta ${selector}>`);
  return html.replace(pattern, `$1${esc(value)}$2`);
};

function breadcrumbs(meta, path) {
  if (!meta.crumbs.length) return '';
  const items = [['DevPath', 'home'], ...meta.crumbs].map(([name, page], index, all) => ({
    '@type': 'ListItem',
    position: index + 1,
    name,
    item: `${ORIGIN}${index === all.length - 1 ? path : pageHref(page)}`,
  }));
  const data = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items };
  // "<" is escaped so no data value can close the script element.
  return `  <script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>\n`;
}

/** index.html, adapted for one URL. */
function page(template, path, { appHtml = '', meta, indexable = meta.indexable }) {
  const url = `${ORIGIN}${path}`;
  let html = absolutizeAssets(template, BASE);
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(meta.title)}</title>`);
  html = setMeta(html, 'name="description"', meta.description);
  html = setMeta(html, 'property="og:title"', meta.title);
  html = setMeta(html, 'property="og:description"', meta.description);
  html = setMeta(html, 'property="og:url"', url);
  html = setMeta(html, 'name="twitter:title"', meta.title);
  html = setMeta(html, 'name="twitter:description"', meta.description);
  if (indexable) html = html.replace(/<link rel="canonical" href="[^"]*"/, `<link rel="canonical" href="${esc(url)}"`);
  else html = html.replace(/\s*<link rel="canonical" href="[^"]*" \/>/, '\n  <meta name="robots" content="noindex" />');
  html = html.replace('</head>', `${indexable ? breadcrumbs(meta, path) : ''}</head>`);
  html = html.replace('<div id="app"></div>', appHtml ? `<div id="app" data-prerendered>${appHtml}</div>` : '<div id="app"></div>');
  return html;
}

async function writePage(path, html) {
  const file = join(OUT, path.slice(BASE.length), 'index.html');
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
}

/** Run worker(item, profile) over items, size at a time; each lane has its own browser profile. */
async function pool(items, size, worker) {
  const queue = [...items];
  await Promise.all(Array.from({ length: size }, async () => {
    const profile = await mkdtemp(join(tmpdir(), 'devpath-build-'));
    try {
      while (queue.length) await worker(queue.shift(), profile);
    } finally {
      await rm(profile, { recursive: true, force: true }).catch(() => {});
    }
  }));
}

const started = Date.now();
const template = await readFile(join(root, 'index.html'), 'utf8');
if (!template.includes('<div id="app"></div>')) throw new Error('index.html must contain an empty <div id="app"></div>');

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
for (const entry of SITE_FILES) await cp(join(root, entry), join(OUT, entry), { recursive: true });
await writeFile(join(OUT, '.nojekyll'), '');

const browser = findBrowser();
const server = await startServer();
const paths = publicPaths();
try {
  await pool(paths, CONCURRENCY, async (path, profile) => {
    const dom = await capture(browser, `${server.url}${path}`, profile);
    const meta = pageMeta(parseRoute(path));
    await writePage(path, page(template, path, { appHtml: appMarkup(dom, path), meta }));
  });
} finally {
  server.stop();
}

// Signed-in and personal pages get the app shell (HTTP 200 on reload) but stay out of the index.
const privatePages = STATIC_PAGES.filter((name) => !paths.includes(pageHref(name)));
for (const name of privatePages) {
  await writePage(pageHref(name), page(template, pageHref(name), { meta: pageMeta({ page: name }) }));
}

// GitHub Pages serves 404.html, with status 404, for any path that has no file.
const notFound = page(template, BASE, { meta: pageMeta({ page: 'not-found' }), indexable: false });
await writeFile(join(OUT, '404.html'), notFound);

const today = new Date().toISOString().slice(0, 10);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths
  .map((path) => `  <url>\n    <loc>${esc(`${ORIGIN}${path}`)}</loc>\n    <lastmod>${today}</lastmod>\n  </url>`)
  .join('\n')}\n</urlset>\n`;
await writeFile(join(OUT, 'sitemap.xml'), sitemap);

console.log(`Built ${paths.length} pre-rendered pages, ${privatePages.length} app pages, 404.html and sitemap.xml into ${OUT} in ${((Date.now() - started) / 1000).toFixed(1)}s`);
