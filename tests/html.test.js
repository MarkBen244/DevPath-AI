import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { esc, externalLink, safeHttpUrl, techHref } from '../src/lib/html.js';

describe('esc', () => {
  it('escapes every character that can break out of text or a quoted attribute', () => {
    assert.equal(esc(`<img src=x onerror="a('b')">&`), '&lt;img src=x onerror=&quot;a(&#39;b&#39;)&quot;&gt;&amp;');
  });
  it('turns null and undefined into an empty string and stringifies other values', () => {
    assert.equal(esc(null), '');
    assert.equal(esc(undefined), '');
    assert.equal(esc(42), '42');
  });
});

describe('safeHttpUrl', () => {
  it('keeps absolute http and https URLs', () => {
    assert.equal(safeHttpUrl('https://github.com/x/y'), 'https://github.com/x/y');
    assert.equal(safeHttpUrl('http://example.com'), 'http://example.com/');
  });
  it('rejects script and data URLs, relative paths and junk', () => {
    for (const value of ['javascript:alert(1)', ' JavaScript:alert(1)', 'data:text/html,<script>1</script>', 'vbscript:x', '/relative', 'not a url', '', null]) {
      assert.equal(safeHttpUrl(value), '', String(value));
    }
  });
});

describe('links', () => {
  it('encodes route parameters', () => {
    assert.equal(techHref('Git & GitHub'), '#tech/Git%20%26%20GitHub');
    assert.equal(techHref('"><svg>'), '#tech/%22%3E%3Csvg%3E');
  });
  it('escapes external link text and URL, and opens without leaking the opener', () => {
    const html = externalLink('https://x.example/?a="b"', '<b>Docs</b>');
    assert.match(html, /href="https:\/\/x\.example\/\?a=&quot;b&quot;"/);
    assert.match(html, /&lt;b&gt;Docs&lt;\/b&gt;/);
    assert.match(html, /rel="noopener noreferrer"/);
  });
});
