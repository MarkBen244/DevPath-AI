# DevPath

A guided DevOps learning roadmap for students and beginners. It covers:

- an interactive map of what to learn and in what order
- career paths and project briefs
- role readiness that counts only skills backed by evidence
- matching job postings against your skills
- an optional AI advisor

Plain HTML/CSS/JavaScript (ES modules, no build step), with optional Supabase accounts and sync.

```sh
npm start   # serve at http://127.0.0.1:5500
npm test    # unit tests (Node's built-in test runner)
```

Supabase setup, migrations and Edge Functions: see [SUPABASE_SETUP.md](SUPABASE_SETUP.md). Visual design system: see [DESIGN.md](DESIGN.md).

## The curriculum

The curriculum has 68 technologies in 12 stages, from technical foundations to AI-powered engineering. Each technology has a tier:

- **Must have** (core): what DevOps roles expect. The target is *Demonstrated*.
- **Good to have** (recommended): deepens a profile. The target is *Practising*.
- **Optional**: worth knowing when a role asks for it.

AWS, Microsoft Azure and Google Cloud form one **choice group** ("Cloud provider"). Roles and projects require *a* cloud provider; the learner picks one and learns it well. A group counts as one step towards readiness, and its status comes from the most advanced member the learner has started.

## The map

`#roadmap` draws the stages down a spine, with each technology as a patch on either side:

- A patch's frame shows its tier, and its stitched roundel shows the learner's status.
- A must-have also carries a rim label with its state and how many later topics build on it ("Opens 4").
- The three cloud providers hang off one fork in the thread, labelled "pick one".
- Hovering or focusing a patch traces its whole prerequisite chain.

The page header shows readiness for the learner's target role beside the **Continue** button. It also holds the tier filters and the **Map** / **List** switch.

A stage index lists the 12 stages and marks the one in view. On wide screens it stays beside the map; on narrower screens it is a strip of stage marks. Choosing a stage moves along the map in place and keeps the filters.

To link to one place on the map, use `#roadmap/<technology id>` or `#roadmap/stage-<n>` (stages count from 1). The map scrolls there and highlights it. A link shows every tier, so its target is always on the map.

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
  lib/                 pure logic (tested): progress, merging, readiness, job matching, HTML escaping
  views/               one module per area; each returns an HTML string
    map.js             the roadmap map and cloud fork, stage index, list, legend and controls
    patch.js           status roundel, readiness ring, icon set and the logo mark
tests/                 node --test suites, including roadmap data integrity checks
supabase/
  migrations/          database schema, applied with `supabase db push`
  functions/           roadmap-advisor, delete-account, and _shared helpers
scripts/serve.js       dependency-free static server for local development
```

## Conventions

- Views build HTML strings. Every dynamic value goes through `esc()` from `src/lib/html.js`.
- Navigation uses real links (`#tech/<name>`, `#career/<id>`, `#project/<id>`, `#roadmap/<id>`, `#<page>`). Buttons are only for actions.
- Rendering never writes data. Writes happen in event handlers through `store.updateProgress()` / `store.updateProfile()`.
- Content changes go in `src/data.js`. `npm test` checks that:
  - every reference resolves
  - every technology has a tier
  - every prerequisite comes earlier on the roadmap than the technology that builds on it, so the map always reads top to bottom
- The logo mark lives in `logoMark()` in `src/views/patch.js`. It has a detailed drawing for 24px and up, and a simpler one, `LOGO_SMALL`, below that. The favicon in `index.html` is `LOGO_SMALL` as a data URI, so change both together.
