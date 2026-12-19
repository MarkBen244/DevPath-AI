// Minimal static file server for local development (no dependencies).
// Usage: npm start  ->  http://127.0.0.1:5500  (set PORT to change)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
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
};
const blocked = [/^\.git(\/|$)/, /^\.impeccable(\/|$)/, /^node_modules\//, /^supabase\//, /^\.env/, /^scripts\//, /^tests\//, /^package(-lock)?\.json$/];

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
  const relative = normalize(pathname === '/' ? 'index.html' : pathname.slice(1));
  const file = join(root, relative);
  if (!file.startsWith(root + sep) || blocked.some((pattern) => pattern.test(relative.replaceAll('\\', '/')))) {
    response.writeHead(404, securityHeaders).end('Not found');
    return;
  }
  try {
    const body = await readFile(file);
    response.writeHead(200, { ...securityHeaders, 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    response.end(body);
  } catch {
    response.writeHead(404, securityHeaders).end('Not found');
  }
}).listen(port, host, () => console.log(`DevPath running at http://${host}:${port}`));
