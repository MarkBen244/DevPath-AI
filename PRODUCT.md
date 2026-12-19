# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Students and beginners who are new to tech and want to become DevOps, Cloud or Site Reliability engineers. They study on their own, often unsure what to learn next or how the pieces connect, and use DevPath to plan their learning, record what they practise, and see how close they are to a target role.

## Product Purpose

DevPath turns the large, confusing DevOps landscape into one connected path: what to learn, in what order, why it matters, and how to prove it. Success means a learner always knows their next useful step and builds real evidence (projects, repositories, deployments) rather than ticking boxes.

It is both a real product for learners and a portfolio piece that demonstrates its author's engineering skills to employers, so it must work reliably and show careful craft.

## Positioning

Evidence-aware readiness: a skill only counts toward role readiness when the learner attaches evidence or completes a mapped project with a link. Self-reported progress and verified evidence are always kept distinct, and the product never claims someone is job-ready.

## Operating Context

- Used in a browser on laptops and phones, usually during self-study sessions.
- Learners follow external official documentation and build projects in their own environments; DevPath links out rather than hosting courses.
- Hosted on GitHub Pages at https://markben244.github.io/DevPath-AI/ with a Supabase backend (accounts, sync, Edge Functions).

## Capabilities and Constraints

- Roadmap of stages and technologies with prerequisites; technology reference pages; career paths (DevOps, Cloud, SRE); project briefs; role readiness; job-posting skill mapping; innovation ideas; rules-based recommendations plus an AI roadmap advisor (any OpenAI-compatible provider, currently Groq).
- Technologies are tiered as must-have, good to have, and optional. For the cloud provider the learner picks one (Azure, AWS or Google Cloud); cloud concepts are must-have.
- Works offline-first in the browser without an account (local preview); accounts sync progress across devices.
- Plain HTML, CSS and ES-module JavaScript with no build step; must stay hostable on GitHub Pages. Saved progress is keyed by technology name, so existing names must not be renamed.
- Curriculum content is DevPath's own; other roadmaps may be used as a coverage checklist but their structure, wording and visual design are not copied.

## Brand Commitments

- Name: DevPath (keep). The logo mark is being replaced.
- Voice: calm, supportive, honest; no hype, no hiring guarantees; distinguishes self-reported progress from evidence.

## Evidence on Hand

- Real curriculum content, career paths, project briefs and innovation ideas in `src/data.js`.
- No testimonials, user counts, outcomes data or press exist; do not fabricate any.

## Product Principles

1. Always show the next useful step, with the reason it matters.
2. Evidence over checklists: progress is proven by things the learner built.
3. Honest estimates: readiness is a planning aid, never a guarantee.
4. Connected, not listed: show how skills depend on and lead to each other.
5. Beginner-first clarity: plain language, must-haves separated from extras.

## Accessibility & Inclusion

WCAG 2.1 AA: keyboard navigation, visible focus, screen-reader labels, sufficient contrast, and full respect for reduced-motion preferences.
