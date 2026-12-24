# Enable accounts and cloud sync

The app runs in local preview mode until a Supabase project is configured. If Supabase is not configured or its client library cannot load, the app keeps working with device-local storage.

## 1. Browser configuration

1. Create a Supabase project and copy its project URL and **publishable key** (older projects may call this the anon key).
2. Put those values in `supabase-config.js`. That file is loaded by the browser, so use only the publishable/anon key. Never put a service-role or secret key there.

## 2. Database (migrations)

The schema lives in `supabase/migrations/` and is applied with the Supabase CLI (no install needed, `npx` downloads it):

```sh
npx supabase@latest login
npx supabase@latest link --project-ref <your-project-ref>   # the ref is the subdomain of your project URL
npx supabase@latest db push --remote                         # or: npm run db:push
```

- `20261218000000_initial_schema.sql` is the original `supabase-schema.sql`. It is idempotent, so it is safe even if you already ran that file by hand in the SQL Editor.
- `20261218000100_sync_limits_deletion_rate_limits.sql` adds:
  - a server-managed `version` column and `updated_at` trigger, used for conflict-safe sync between devices;
  - size and shape limits on the `profile` (16 KiB) and `progress` (512 KiB) JSON columns;
  - a policy letting users delete their own saved state;
  - a per-minute advisor rate limit, and a refund function so failed advisor calls don't use up the monthly allowance.

- `20261222000000_analytics.sql` adds anonymous usage analytics:
  - `analytics_events`, which anyone may insert into but nobody can read through the Data API;
  - `analytics_admins`, the accounts allowed to see the report;
  - `analytics_report()`, which the owner-only **/stats/** page calls.

- `20261224000000_analytics_demo_events.sql` allows the landing readiness check's two events.
- `20261224000100_public_profiles.sql` adds opt-in public profiles:
  - `public_profiles` (handle and display name only), which owners manage through row-level security and nobody else can read directly;
  - `public_profile(handle)`, a security-definer function that builds the public view live from the learner's saved progress, returning only skills marked Demonstrated with an `https://` evidence link and completed projects with a link;
  - `profile_badge(h)`, which returns shields.io endpoint JSON for the README badge.
- `20261224000200_growth_events.sql` allows the sharing, weekly-goal and page-speed events, and adds `analytics_vitals()` for the speed table on the stats page.

No CLI? You can paste the files, in order, into the SQL Editor instead.

### Seeing the usage stats

The stats page is at `<your site>/stats/`. It is not linked from the navigation. To allow your account to read it, run this once in the SQL Editor:

```sql
insert into public.analytics_admins (user_id)
select id from auth.users where email = 'you@example.com';
```

Opening the stats page also stops that browser from recording its own visits. To learn where visitors came from, add `?utm_source=<name>` to links you share, for example `https://<your site>/?utm_source=linkedin`.

Access is enforced by Postgres row-level security, not by hiding rows in the UI. Keep the Supabase Data API limited to the tables you intend to expose.

## 3. Auth settings

In **Authentication → URL Configuration**:

- Set the **Site URL** to where the app is served.
- Add every origin you use to **Redirect URLs**, for example `http://127.0.0.1:5500` (local, `npm start`) and your production URL. Sign-up confirmation emails link back to the page the user signed up from.

Configure email confirmation as you prefer. If it is on, new users confirm by email and are signed in automatically when they open the link.

## 4. Edge Functions

There are two functions. Both check the caller's session with Supabase Auth themselves; `supabase/config.toml` turns off gateway JWT verification because newer publishable keys are not JWTs. Shared code is in `supabase/functions/_shared/`.

| Function | Purpose |
| --- | --- |
| `roadmap-advisor` | Conversational advisor using any OpenAI-compatible model provider. Keeps the model key server-side, sends only role/skill/project status (no links or email), 25 requests per month and 5 per minute per user. |
| `delete-account` | Permanently deletes the signed-in user. Their `learner_state` and `advisor_usage` rows are removed by cascade. |

In the Dashboard, open **Edge Functions → Secrets** and add:

- `APP_ORIGIN`: the exact page origin, including scheme and port. You can list several, separated by commas, e.g. `http://127.0.0.1:5500,https://devpath.example.com`.

Supabase injects the project URL and API keys into the function runtime.

### Choosing the advisor's model provider

The advisor talks to any provider with an OpenAI-compatible chat-completions API. Set these secrets (no redeploy needed after changing them):

| Secret | Meaning |
| --- | --- |
| `LLM_BASE_URL` | API base URL. Defaults to `https://api.openai.com/v1`. Must be `https`. |
| `LLM_API_KEY` | The provider's API key. Optional only for a self-hosted endpoint that doesn't need one. |
| `LLM_MODEL` | Model name as the provider spells it. |
| `LLM_TIMEOUT_MS` | Optional. Default 30000, maximum 120000. Raise it for slow self-hosted models. |
| `LLM_MAX_TOKENS` | Optional. Reply token budget, default 1500. Reasoning models (such as gpt-oss) spend part of it thinking. |

Examples:

| Provider | `LLM_BASE_URL` | `LLM_API_KEY` | `LLM_MODEL` (example) |
| --- | --- | --- | --- |
| OpenAI | *(leave unset)* | key from platform.openai.com | `gpt-4.1-mini` |
| Ollama Cloud | `https://ollama.com/v1` | key from ollama.com/settings/keys | a cloud model, e.g. `gpt-oss:120b` |
| Groq | `https://api.groq.com/openai/v1` | key from console.groq.com | `openai/gpt-oss-120b` |
| OpenRouter | `https://openrouter.ai/api/v1` | key from openrouter.ai | a model ID from openrouter.ai/models |
| Your own Ollama | `https://<your-public-https-host>/v1` | whatever your proxy checks | `llama3.2` |

Model names change often and providers retire old ones (Groq retired `llama-3.3-70b-versatile` in August 2026); check the provider's model list. Older `OPENAI_API_KEY` / `OPENAI_MODEL` secrets still work as fallbacks.

An Ollama running on your own PC (`http://localhost:11434`) can't be reached by Supabase's servers. To use it you must publish it over HTTPS (for example with Cloudflare Tunnel) and protect it so only your function can call it, and the PC must stay on. A hosted provider is simpler.

If the advisor fails, **Edge Functions → roadmap-advisor → Logs** shows the provider's status code and error message (never the learner's question). Failed calls don't count toward a user's monthly limit.

Deploy:

```sh
npm run functions:deploy
# same as:
npx supabase@latest functions deploy roadmap-advisor --use-api
npx supabase@latest functions deploy delete-account --use-api
```

Type-check them locally with `npm run check:functions`, and run their tests with `npm run test:functions` (this includes a live test against a local Ollama when one is running).

## 5. Run locally

Serve the folder over HTTP (ES modules don't load from `file://` URLs):

```sh
npm start        # http://127.0.0.1:5500
npm test         # unit tests for progress, merge and job-matching logic
```

Then create an account, confirm the email if required, and sign in. On the first sign-in to an account with no saved data, the app asks whether to import this browser's progress or start clean.

## How sync works

- Edits are saved locally immediately and uploaded about a second later (debounced), not on every page view.
- Each upload only succeeds if the row's `version` matches the version this device last saw. If another device wrote first, the app downloads its copy, merges record by record (the newest edit of each skill or project wins; a reset on any device clears older records), and retries.
- Pending edits are also sent when the tab is hidden or the connection comes back. Signing out warns you if something hasn't synced yet.

## Updating supabase-js

`index.html` pins an exact supabase-js version with a Subresource Integrity hash. To upgrade:

```sh
V=$(npm view @supabase/supabase-js version)
curl -sL "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@$V/dist/umd/supabase.js" | openssl dgst -sha384 -binary | openssl base64 -A
```

Put the new version in the script URL and `sha384-<output>` in its `integrity` attribute.

## Costs and privacy

Hosted model APIs are usually usage-billed by their provider. The advisor function keeps the model key server-side, requires an authenticated user, limits input length, restricts the allowed web origin, and enforces monthly and per-minute quotas. A publishable key is expected in a browser; a secret/service-role key is never safe there.

Usage analytics are first-party and anonymous. Each browser gets a random id, and no email, account id, IP address or typed text is stored; referrers are reduced to the site's host name. Nothing is recorded on local hosts, or in browsers that send Global Privacy Control or Do Not Track.
