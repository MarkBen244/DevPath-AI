import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { checkGitHubEvidence, parseGitHubRepo } from '../src/lib/evidence.js';

describe('parseGitHubRepo', () => {
  it('reads owner and repository from repository links, including deep links and .git', () => {
    assert.deepEqual(parseGitHubRepo('https://github.com/sam-learns/linux-server'), { owner: 'sam-learns', repo: 'linux-server' });
    assert.deepEqual(parseGitHubRepo('https://www.github.com/Sam/pipeline.app/tree/main/src'), { owner: 'Sam', repo: 'pipeline.app' });
    assert.deepEqual(parseGitHubRepo('https://github.com/sam/infra.git'), { owner: 'sam', repo: 'infra' });
  });
  it('flags GitHub pages that are not a repository', () => {
    for (const url of ['https://github.com/', 'https://github.com/sam-learns', 'https://github.com/sam/..', 'https://github.com/-bad/repo']) {
      assert.equal(parseGitHubRepo(url), 'not-a-repo', url);
    }
  });
  it('ignores links that are not on github.com', () => {
    for (const url of ['https://gitlab.com/sam/repo', 'https://sam.github.io/site', 'https://example.com/github.com/a/b', 'not a url', '']) {
      assert.equal(parseGitHubRepo(url), null, url);
    }
  });
});

const reply = (status, body = {}) => async () => ({ ok: status >= 200 && status < 300, status, json: async () => body });

describe('checkGitHubEvidence', () => {
  it('accepts a public repository with content, and asks the right API URL', async () => {
    let asked = '';
    const result = await checkGitHubEvidence('https://github.com/sam/linux-server/blob/main/README.md', {
      fetchImpl: async (url) => { asked = url; return { ok: true, status: 200, json: async () => ({ private: false, size: 120 }) }; },
    });
    assert.deepEqual(result, { ok: true });
    assert.equal(asked, 'https://api.github.com/repos/sam/linux-server');
  });
  it('does not call GitHub for other links', async () => {
    const result = await checkGitHubEvidence('https://my-app.example.com', { fetchImpl: async () => assert.fail('fetched') });
    assert.deepEqual(result, { ok: true });
  });
  it('rejects missing or private (404), private and empty repositories, and profile links', async () => {
    assert.equal((await checkGitHubEvidence('https://github.com/sam/nope', { fetchImpl: reply(404) })).ok, false);
    assert.equal((await checkGitHubEvidence('https://github.com/sam/secret', { fetchImpl: reply(200, { private: true, size: 5 }) })).ok, false);
    assert.equal((await checkGitHubEvidence('https://github.com/sam/empty', { fetchImpl: reply(200, { private: false, size: 0 }) })).ok, false);
    assert.equal((await checkGitHubEvidence('https://github.com/sam', { fetchImpl: async () => assert.fail('fetched') })).ok, false);
  });
  it('is inconclusive, not a rejection, when GitHub cannot answer', async () => {
    assert.equal((await checkGitHubEvidence('https://github.com/sam/repo', { fetchImpl: reply(403) })).ok, null);
    assert.equal((await checkGitHubEvidence('https://github.com/sam/repo', { fetchImpl: reply(500) })).ok, null);
    assert.equal((await checkGitHubEvidence('https://github.com/sam/repo', { fetchImpl: async () => { throw new TypeError('offline'); } })).ok, null);
  });
});
