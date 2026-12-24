import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { test } from 'node:test';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const SITE = 'https://markben244.github.io/DevPath-AI/';

const meta = (attr, name) => html.match(new RegExp(`<meta ${attr}="${name}" content="([^"]*)"`))?.[1];

/** Width and height from a PNG's IHDR chunk. */
function pngSize(path) {
  const buf = readFileSync(path);
  assert.equal(buf.toString('hex', 0, 8), '89504e470d0a1a0a', `${path} is not a PNG`);
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

test('canonical, og:url and the sitemap agree on the site address', () => {
  assert.match(html, new RegExp(`<link rel="canonical" href="${SITE}"`));
  assert.equal(meta('property', 'og:url'), SITE);
  const sitemap = readFileSync(new URL('../sitemap.xml', import.meta.url), 'utf8');
  assert.match(sitemap, new RegExp(`<loc>${SITE}</loc>`));
});

test('the preview image exists at the size the tags declare', () => {
  const image = meta('property', 'og:image');
  assert.ok(image.startsWith(SITE), 'og:image must be an absolute URL on the site');
  assert.equal(meta('name', 'twitter:image'), image);
  const file = new URL(`../${image.slice(SITE.length)}`, import.meta.url);
  assert.ok(existsSync(file), `${image} is missing from the repo`);
  const { width, height } = pngSize(file);
  assert.equal(String(width), meta('property', 'og:image:width'));
  assert.equal(String(height), meta('property', 'og:image:height'));
  // LinkedIn needs at least 1200x627 at about 1.91:1.
  assert.ok(width >= 1200 && height >= 627 && Math.abs(width / height - 1.91) < 0.02);
});

test('every preview tag has text and descriptions stay snippet-length', () => {
  for (const [attr, name] of [['property', 'og:title'], ['property', 'og:description'], ['property', 'og:image:alt'], ['name', 'twitter:card'], ['name', 'description']]) {
    assert.ok(meta(attr, name)?.trim(), `${name} is empty`);
  }
  assert.ok(meta('name', 'description').length <= 160);
  assert.ok(meta('property', 'og:description').length <= 200);
});

test('structured data is valid JSON with a WebSite entry', () => {
  const block = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(block, 'no JSON-LD block');
  const data = JSON.parse(block[1]);
  const site = data['@graph'].find((item) => item['@type'] === 'WebSite');
  assert.equal(site.url, SITE);
});
