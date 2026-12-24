// Minimal static file server for local development (no dependencies).
// Usage: npm start  ->  http://127.0.0.1:5500  (set PORT to change)
//   BASE_PATH=/DevPath-AI/  serves the site under that path, as GitHub Pages does.
//   SITE_DIR=_site          serves the built site from `npm run build` instead of the source.
// Page URLs such as /tech/docker/ have no file in the source tree; they get index.html, as the
// pre-rendered build would give them their own copy.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { absolutizeAssets } from './html-paths.mjs';

const projectRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const root = process.env.SITE_DIR ? resolve(projectRoot, process.env.SITE_DIR) : projectRoot;
const base = `/${String(process.env.BASE_PATH || '').replace(/^\/+|\/+$/g, '')}/`.replace('//', '/');
const port = Number(process.env.PORT) || 5500;
const host = process.env.HOST || '127.0.0.1';
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
};
const blocked = [/^\.git(\/|$)/, /^_site(\/|$)/, /^research_notes(\/|$)/, /^reports(\/|$)/, /^\.impeccable(\/|$)/, /^node_modules\//, /^supabase\//, /^\.env/, /^scripts\//, /^tests\//, /^package(-lock)?\.json$/];

// The same protections a production host should send. On GitHub Pages the CSP comes from the meta
// tag in index.html and the frame check from src/main.js, because Pages cannot set headers.
// No X-Frame-Options here: editor previews (VS Code's browser) show local pages in a frame.
const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
};

createServer(async (request, response) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  } catch {
    // A malformed escape such as "/%E0%A4%A" must not crash the server.
    response.writeHead(400, securityHeaders).end('Bad request');
    return;
  }
  if (!pathname.startsWith(base)) {
    if (`${pathname}/` === base) {
      response.writeHead(301, { ...securityHeaders, Location: base }).end();
      return;
    }
    response.writeHead(404, securityHeaders).end('Not found');
    return;
  }
  const inSite = pathname.slice(base.length);
  const relative = normalize(inSite === '' || inSite.endsWith('/') ? `${inSite}index.html` : inSite);
  const file = join(root, relative);
  if (!file.startsWith(root + sep) || blocked.some((pattern) => pattern.test(relative.replaceAll('\\', '/')))) {
    response.writeHead(404, securityHeaders).end('Not found');
    return;
  }
  const html = { ...securityHeaders, 'Content-Type': types['.html'], 'Cache-Control': 'no-store' };
  try {
    let body = await readFile(file);
    // The source index.html at the site root gets absolute asset URLs too, like every built page.
    if (!process.env.SITE_DIR && relative === 'index.html') body = absolutizeAssets(body.toString('utf8'), base);
    response.writeHead(200, { ...securityHeaders, 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    response.end(body);
  } catch {
    // A page URL without its own file: the built site answers with its 404 page (like GitHub
    // Pages); the source tree answers with the app, which routes on the URL.
    if (extname(relative) && !relative.endsWith('index.html')) {
      response.writeHead(404, securityHeaders).end('Not found');
      return;
    }
    try {
      if (process.env.SITE_DIR) {
        response.writeHead(404, html).end(await readFile(join(root, '404.html')));
      } else {
        const page = absolutizeAssets(await readFile(join(root, 'index.html'), 'utf8'), base);
        response.writeHead(200, html).end(page);
      }
    } catch {
      response.writeHead(404, securityHeaders).end('Not found');
    }
  }
}).listen(port, host, () => console.log(`DevPath running at http://${host}:${port}${base}`));
