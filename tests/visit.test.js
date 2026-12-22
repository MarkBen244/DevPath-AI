import assert from 'node:assert/strict';
import { test } from 'node:test';
import { visitSource } from '../src/lib/visit.js';

const OWN = 'markben244.github.io';

test('keeps only the referring host, without www', () => {
  assert.deepEqual(visitSource('https://www.linkedin.com/feed/update/urn:li:activity:123?x=1', '', OWN), { referrer: 'linkedin.com', utm_source: null });
});

test('ignores internal navigation and non-web referrers', () => {
  assert.equal(visitSource(`https://${OWN}/DevPath-AI/#roadmap`, '', OWN).referrer, null);
  assert.equal(visitSource('android-app://com.linkedin.android/', '', OWN).referrer, null);
  assert.equal(visitSource('', '', OWN).referrer, null);
  assert.equal(visitSource('not a url', '', OWN).referrer, null);
});

test('reads utm_source, trimmed, lowercased and length-limited', () => {
  assert.equal(visitSource('', '?utm_source= LinkedIn ', OWN).utm_source, 'linkedin');
  assert.equal(visitSource('', '?utm_source=' + 'a'.repeat(200), OWN).utm_source.length, 60);
  assert.equal(visitSource('', '?ref=x', OWN).utm_source, null);
});
