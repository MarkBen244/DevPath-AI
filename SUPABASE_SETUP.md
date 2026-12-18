# Enable accounts and cloud sync

The app runs in local preview mode until a Supabase project is configured.

1. Create a Supabase project and copy its project URL and **publishable key** (older projects may call this the anon key).
2. Put those values in `supabase-config.js`. That file is loaded by the browser, so use only the publishable/anon key. Never put a service-role or secret key there.
3. Run `supabase-schema.sql` in the project’s SQL Editor. It creates the learner state table and row-level security policies so an authenticated user can only read or write their own row.
4. In Supabase Auth settings, configure email confirmation and add the local development URL to the allowed redirect URLs.
5. Serve this folder from a local web server rather than opening `index.html` as a `file://` URL. Then create an account, confirm the email if required, and sign in.
6. To enable the conversational advisor:
   - Run the SQL file first so the monthly quota function exists.
   - Install/use the Supabase CLI, sign in, and link this folder to the project. The repository includes `supabase/config.toml`; it disables gateway JWT verification for this function because newer publishable keys are not JWTs. The function validates the user's bearer token itself through Supabase Auth.
   - In the Supabase Dashboard, open **Edge Functions → Secrets** and add `OPENAI_API_KEY`, `OPENAI_MODEL`, and `APP_ORIGIN`. `APP_ORIGIN` must exactly match the page origin, including scheme and port, for example `http://127.0.0.1:5500` while using that local server. Supabase injects project URL and API key variables into the function runtime.
   - Deploy the function with `supabase functions deploy roadmap-advisor --use-api` (or `npx supabase@latest functions deploy roadmap-advisor --use-api`).

The browser client uses Supabase Auth and the Data API. Access is enforced by Postgres row-level security, not by hiding rows in the UI. On the first login to an account with no saved row, the app asks whether to import any existing browser-local progress or start clean. Keep the Supabase Data API limited to the tables you intend to expose. A publishable key is expected in a browser; a secret/service-role key is never safe there.

The model API is usage-billed by its provider. The function keeps the model key server-side, requires an authenticated user, sends only role/skill/project status context (not project URLs or email), limits input length, restricts the allowed web origin, and enforces the monthly request quota. If Supabase is not configured or its client library cannot load, the app continues to use the existing device-local preview mode.
