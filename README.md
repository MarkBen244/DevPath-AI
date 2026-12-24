# DevPath

[![Tests](https://github.com/MarkBen244/DevPath-AI/actions/workflows/test.yml/badge.svg)](https://github.com/MarkBen244/DevPath-AI/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-2e6a4c.svg)](LICENSE)

**A guided DevOps learning roadmap where every skill is earned, not just ticked off.**

**[Live demo →](https://markben244.github.io/DevPath-AI/)** No account needed: progress saves in your browser. Sign up to sync it across devices.

![The DevPath roadmap: stages down a stitched spine, each technology a patch showing its tier and the learner's progress](docs/screenshots/roadmap.png)

## Why I built it

Beginners who want to get into DevOps face a list of 60+ tools and no idea what matters, what comes first, or when they actually know something. Most roadmaps are static checklists, and ticking a box proves nothing.

DevPath answers three questions:

- **What should I learn, and in what order?** 68 technologies in 12 stages, each marked *must have*, *good to have* or *optional*. Prerequisites always come first.
- **Where am I?** An interactive map shows your progress on every topic and traces what each one builds on.
- **Am I ready for the job?** Readiness for a role counts a skill only once you attach evidence: a repository, a deployment or an assessment.

| Dashboard | Technology page | Mobile |
|---|---|---|
| ![Dashboard with next step, readiness ring and earned patches](docs/screenshots/dashboard.png) | ![Docker technology page with what to learn and the progress form](docs/screenshots/technology.png) | ![The roadmap on a phone](docs/screenshots/mobile-roadmap.png) |

## What's inside

- **Try it before signing up:** a readiness check on the home page. Pick a role, tick the skills you already use, and see how far you are, with "proven" kept separate from "you use".
- **Interactive roadmap map:** an SVG thread drawn from the live layout. Hover or focus any topic to trace its full prerequisite chain; arrow keys move between topics. It has a stage index, tier filters and a list view, and you can link directly to any topic or stage.
- **How to prove it:** every technology page lists two small builds that leave public evidence, and what a reviewer looks for.
- **Evidence-based readiness:** for DevOps Engineer, Cloud Engineer and SRE, built from the same progress data. GitHub evidence links are checked with the GitHub API when saved: the repository must exist, be public and not be empty.
- **Public profiles (opt-in):** a shareable page at `/u/?h=<handle>` listing only skills marked Demonstrated with an evidence link, each linked to the work. It is built live by a database function, so it can't claim more than the learner's saved progress. A README badge shows the count of proven skills.
- **Progress card:** a 1200×630 image of your readiness and proven skills, drawn in the browser for LinkedIn or X posts.
- **Weekly goal:** optional, with a streak that a paused week doesn't break. No leaderboards.
- **Installable and offline:** a web app manifest and a network-first service worker.
- **Job analysis:** paste a job posting and DevPath maps the skills it mentions against your progress.
- **AI roadmap advisor:** works with any OpenAI-compatible provider (Groq, OpenAI, Ollama and others), via a Supabase Edge Function.
- **Local-first sync:** works fully offline in the browser. With an account, progress syncs across devices, and edits made on two devices are merged instead of overwritten.

## Engineering highlights

- **No framework.** Plain ES modules, HTML and CSS. Pages are built as HTML strings, with every dynamic value escaped. The source runs as-is; the only build step pre-renders it for search engines and link previews.
- **Real URLs, pre-rendered.** Every page has its own path (`/tech/docker/`, `/career/sre/`). At deploy, a headless browser renders each of the 82 public pages to static HTML with its own title, description, canonical link and structured data, and writes the sitemap and a real 404 page. The app then takes over in place, with no layout shift.
- **Security:**
  - Supabase row-level security limits every learner to their own data.
  - Secret keys exist only on the server, inside the Edge Functions.
  - The functions only accept requests from the app's own site.
  - The AI advisor is rate limited per user, per minute and per month.
  - Stored data is checked when it loads, and a Content-Security-Policy limits where scripts can come from and where data can go.
  - A full audit, including a payload-injection test of every page, found and fixed one stored-XSS bug.
- **Privacy-respecting analytics:** first-party and anonymous, stored in Supabase, with no third-party script. Each browser gets a random id; no emails, IP addresses or typed text are kept, and Global Privacy Control and Do Not Track are honoured. An owner-only stats page shows visitors, sources, a visit-to-evidence funnel and the most viewed topics.
- **Sync that handles conflicts:** each saved record carries a version number. If two devices edit at once, the second save is rejected, the records are merged, and the save is retried.
- **Accessibility:** a real link for every navigation, accessible dialogs and visible focus. With `prefers-reduced-motion`, the motion is removed but every state change stays visible.
- **Tested:** Node's built-in test runner covers progress logic, merging, readiness, job matching, routing, page metadata, HTML escaping, referrer handling and roadmap data integrity. Every push to `main` runs the tests, builds the site and deploys it to GitHub Pages with GitHub Actions.
- **Design system:** documented in [DESIGN.md](DESIGN.md).

**Stack:** JavaScript (ES modules), HTML, CSS, SVG · Supabase (Postgres, Auth, Edge Functions on Deno) · GitHub Pages · GitHub Actions

## Run it locally

```sh
npm start      # serve the source at http://127.0.0.1:5500 (Node 22+, no install step)
npm test       # unit tests
npm run build  # pre-render the site into _site/ (needs Chrome or Edge; set CHROME_PATH if it isn't found)
```

The app works under any base path. To try it exactly as GitHub Pages serves it:

```sh
BASE_PATH=DevPath-AI npm start                       # the source, at /DevPath-AI/
SITE_DIR=_site BASE_PATH=DevPath-AI npm start        # the built site, with 404.html for unknown paths
```

Deploying: in the repository's Settings → Pages, set the source to **GitHub Actions**. [.github/workflows/pages.yml](.github/workflows/pages.yml) then tests, builds and publishes every push to `main`.

Supabase setup, migrations and Edge Functions: see [SUPABASE_SETUP.md](SUPABASE_SETUP.md).

## What's next

- Separate database tables per record type, instead of one document per learner.
- Learning tracks for each cloud provider beyond the shared core.
- Shareable read-only profiles, so a learner can link their evidence-backed progress in a job application.

## The curriculum

The curriculum has 68 technologies in 12 stages, from technical foundations to AI-powered engineering. Each technology has a tier:

- **Must have** (core): what DevOps roles expect. The target is *Demonstrated*.
- **Good to have** (recommended): deepens a profile. The target is *Practising*.
- **Optional**: worth knowing when a role asks for it.

AWS, Microsoft Azure and Google Cloud form one **choice group** ("Cloud provider"). Roles and projects require *a* cloud provider; the learner picks one and learns it well. A group counts as one step towards readiness, and its status comes from the most advanced member the learner has started.

## The map

`/roadmap/` draws the stages down a spine, with each technology as a patch on either side:

- A patch's frame shows its tier, and its stitched roundel shows the learner's status.
- A must-have also carries a rim label with its state and how many later topics build on it ("Opens 4").
- The three cloud providers hang off one fork in the thread, labelled "pick one".
- Hovering or focusing a patch traces its whole prerequisite chain.

The page header shows readiness for the learner's target role beside the **Continue** button. It also holds the tier filters and the **Map** / **List** switch.

A stage index lists the 12 stages and marks the one in view. On wide screens it stays beside the map; on narrower screens it is a strip of stage marks. Choosing a stage moves along the map in place and keeps the filters.

To link to one place on the map, use `/roadmap/?focus=<technology id>` or `/roadmap/?focus=stage-<n>` (stages count from 1). The map scrolls there and highlights it. A link shows every tier, so its target is always on the map.

## Motion

- **Arriving at the map:** the gold thread stitches down to where the learner is, stages settle in as they scroll into view, and the next patch answers with a single ripple.
- **Earning a skill:** saving a skill as *Demonstrated* plays once, on the recorded patch beside **Save**:
  1. The ring closes from where it was.
  2. The patch fills.
  3. A check is sewn on, then the evidence ring appears.

  From *Practising* the ring is already closed, so the fill starts at once.
- **Changing routes:** the old page fades out, then the new one fades in (where the browser supports view transitions).

Motion never replays on a same-page re-render. A re-render also keeps the control the learner used where it was on screen, even when something above it changes height.

With `prefers-reduced-motion`, nothing travels:

- The map appears already drawn.
- Route changes are instant.
- An earned patch shows its closed ring at once, while the fill, check and evidence ring fade in.

## Layout

```
index.html             page shell; loads supabase-js (pinned + SRI), supabase-config.js, src/main.js
supabase-config.js     browser-safe project URL + publishable key
styles.css             design tokens, the sash shell, the map, every view; reduced-motion rules at the end
assets/fonts/          Archivo (variable width and weight, self-hosted)
src/
  main.js              routing, rendering, events, auth wiring
  data.js              roadmap content: stages, technologies and tiers, choice groups, careers, projects, ideas, job boards
  state.js             in-memory UI state
  store.js             localStorage-backed cache; stamps each edit for merging
  sync.js              Supabase sync: debounced uploads, version checks, merge on conflict
  map.js               map behaviour: draws the threads from the layout, arrival reveal, prerequisite tracing, stage index
  motion.js            entrance count-ups
  ui.js                toasts and accessible modal dialogs
  lib/                 pure logic (tested): progress, merging, readiness, job matching, evidence link checks, HTML escaping
  views/               one module per area; each returns an HTML string
    map.js             the roadmap map and cloud fork, stage index, list, legend and controls
    patch.js           status roundel, readiness ring, icon set and the logo mark
tests/                 node --test suites, including roadmap data integrity checks
supabase/
  migrations/          database schema, applied with `supabase db push`
  functions/           roadmap-advisor, delete-account, and _shared helpers
scripts/serve.js       dependency-free static server for local development (BASE_PATH, SITE_DIR)
scripts/build.mjs      pre-renders every public page into _site/, with sitemap.xml and 404.html
```

## Conventions

- Views build HTML strings. Every dynamic value goes through `esc()` from `src/lib/html.js`.
- Navigation uses real links, built with the helpers in `src/lib/routes.js` (`/tech/<id>/`, `/career/<id>/`, `/project/<id>/`, `/roadmap/?focus=<id>`, `/<page>/`). Old `#…` links are converted on arrival. Buttons are only for actions.
- Rendering never writes data. Writes happen in event handlers through `store.updateProgress()` / `store.updateProfile()`.
- Content changes go in `src/data.js`. `npm test` checks that:
  - every reference resolves
  - every technology has a tier
  - every prerequisite comes earlier on the roadmap than the technology that builds on it, so the map always reads top to bottom
- The logo mark lives in `logoMark()` in `src/views/patch.js`. It has a detailed drawing for 24px and up, and a simpler one, `LOGO_SMALL`, below that. The favicon in `index.html` is `LOGO_SMALL` as a data URI, so change both together.
