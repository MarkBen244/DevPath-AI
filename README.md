# DevPath

A guided engineering learning roadmap: technologies, career paths, project briefs, evidence-aware role readiness, job-posting skill mapping, and an optional AI advisor. Plain HTML/CSS/JavaScript (ES modules, no build step) with optional Supabase accounts and sync.

```sh
npm start   # serve at http://127.0.0.1:5500
npm test    # unit tests (Node's built-in test runner)
```

Supabase setup, migrations and Edge Functions: see [SUPABASE_SETUP.md](SUPABASE_SETUP.md).

## Layout

```
index.html             page shell; loads supabase-js (pinned + SRI), supabase-config.js, src/main.js
supabase-config.js     browser-safe project URL + publishable key
styles.css
src/
  main.js              routing, rendering, events, auth wiring
  data.js              roadmap content: stages, technologies, careers, projects, ideas, job boards
  state.js             in-memory UI state
  store.js             localStorage-backed cache; stamps each edit for merging
  sync.js              Supabase sync: debounced uploads, version checks, merge on conflict
  ui.js                toasts and accessible modal dialogs
  lib/                 pure logic (tested): progress, merging, readiness, job matching, HTML escaping
  views/               one module per area; each returns an HTML string
tests/                 node --test suites, including roadmap data integrity checks
supabase/
  migrations/          database schema, applied with `supabase db push`
  functions/           roadmap-advisor, delete-account, and _shared helpers
scripts/serve.js       dependency-free static server for local development
```

## Conventions

- Views build HTML strings; every dynamic value goes through `esc()` from `src/lib/html.js`.
- Navigation uses real links (`#tech/<name>`, `#career/<id>`, `#project/<id>`, `#<page>`); buttons are only for actions.
- Rendering never writes data. Writes happen in event handlers through `store.updateProgress()` / `store.updateProfile()`.
- Content changes go in `src/data.js`; `npm test` checks that every reference in it resolves.
