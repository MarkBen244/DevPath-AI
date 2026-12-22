// Checks that a GitHub evidence link points at a real, public, non-empty repository.
// Pure apart from the injected fetch, so it is covered by tests/evidence.test.js.

const GITHUB_HOSTS = new Set(['github.com', 'www.github.com']);
const OWNER = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
const REPO = /^[A-Za-z0-9._-]{1,100}$/;

/**
 * Read a URL as a GitHub repository link.
 * Returns { owner, repo } for github.com/<owner>/<repo>[/anything], 'not-a-repo' for other
 * github.com pages (a profile, an organisation, a settings page), or null when it is not GitHub.
 */
export function parseGitHubRepo(value) {
  let url;
  try {
    url = new URL(String(value || ''));
  } catch {
    return null;
  }
  if (!GITHUB_HOSTS.has(url.hostname.toLowerCase())) return null;
  const [owner, rawRepo] = url.pathname.split('/').filter(Boolean);
  const repo = (rawRepo || '').replace(/\.git$/i, '');
  if (!owner || !repo || !OWNER.test(owner) || !REPO.test(repo) || repo === '.' || repo === '..') return 'not-a-repo';
  return { owner, repo };
}

/**
 * Ask GitHub whether the linked repository exists, is public and has content.
 * Resolves to one of:
 *   { ok: true }                      a real repository, or not a GitHub link (nothing to check)
 *   { ok: false, message }            definitely not acceptable evidence; the save should stop
 *   { ok: null, message }             GitHub could not answer (offline, rate limit); save, but say so
 */
export async function checkGitHubEvidence(value, { fetchImpl = fetch, timeoutMs = 8000 } = {}) {
  const parsed = parseGitHubRepo(value);
  if (parsed === null) return { ok: true };
  if (parsed === 'not-a-repo') return { ok: false, message: 'Link to a specific GitHub repository, not a profile or other GitHub page.' };

  let response;
  try {
    response = await fetchImpl(`https://api.github.com/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}`, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    return { ok: null, message: 'GitHub could not be reached, so the repository link was not verified.' };
  }

  if (response.status === 404) {
    return { ok: false, message: `GitHub has no public repository at ${parsed.owner}/${parsed.repo}. Check the link, or make the repository public so others can open your evidence.` };
  }
  if (!response.ok) {
    // 403 and 429 are GitHub's rate limits for unauthenticated requests; anything else is GitHub's problem.
    return { ok: null, message: 'GitHub did not answer the check right now, so the repository link was not verified.' };
  }
  let repo;
  try {
    repo = await response.json();
  } catch {
    return { ok: null, message: 'GitHub sent an unexpected reply, so the repository link was not verified.' };
  }
  if (repo?.private) return { ok: false, message: 'That repository is private. Make it public so others can open your evidence.' };
  if (repo?.size === 0) return { ok: false, message: `${parsed.owner}/${parsed.repo} is empty. Push your work to it first, then link it.` };
  return { ok: true };
}
