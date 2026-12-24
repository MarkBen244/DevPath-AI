---
name: DevPath
description: A DevOps learning roadmap where every skill is a patch, stitched as it is earned.
colors:
  sash: "#1f3d2e"
  sash-2: "#2a5240"
  sash-deep: "#152b20"
  sash-line: "#335845"
  sash-ink: "#f2f0e8"
  sash-ink-2: "#d3ddd5"
  sash-muted: "#a9bcae"
  ground: "#eef0eb"
  surface: "#ffffff"
  surface-2: "#f6f7f4"
  line: "#dde1da"
  line-soft: "#eceee9"
  line-strong: "#c3c9c1"
  ink: "#17221c"
  ink-2: "#3c4a42"
  ink-3: "#59665e"
  stitch-idle: "#84918a"
  thread: "#b88308"
  thread-bright: "#e2b23c"
  thread-ink: "#8a5d00"
  thread-soft: "#fbf2d9"
  thread-edge: "#ecd9a6"
  twill: "#2e6a4c"
  twill-ink: "#245a3f"
  twill-soft: "#e3eee7"
  twill-wash: "#f2f8f4"
  twill-edge: "#a9cbb6"
  core-frame: "#98a39b"
  danger: "#b3261e"
  focus: "#1f5fd1"
typography:
  display:
    fontFamily: "Archivo, Segoe UI, system-ui, -apple-system, sans-serif"
    fontSize: "clamp(2.5rem, 4.6vw, 4.25rem)"
    fontWeight: 800
    lineHeight: 1.02
    letterSpacing: "-0.04em"
  section:
    fontFamily: "Archivo, Segoe UI, system-ui, -apple-system, sans-serif"
    fontSize: "clamp(1.75rem, 3vw, 2.5rem)"
    fontWeight: 780
    lineHeight: 1.2
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Archivo, Segoe UI, system-ui, -apple-system, sans-serif"
    fontSize: "2rem"
    fontWeight: 760
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Archivo, Segoe UI, system-ui, -apple-system, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Archivo, Segoe UI, system-ui, -apple-system, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  ui:
    fontFamily: "Archivo, Segoe UI, system-ui, -apple-system, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 620
    lineHeight: 1.2
  label:
    fontFamily: "Archivo, Segoe UI, system-ui, -apple-system, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.55
  rim:
    fontFamily: "Archivo, Segoe UI, system-ui, -apple-system, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 640
    lineHeight: 1.25
    letterSpacing: "0.07em"
    fontVariation: "'wdth' 72"
rounded:
  sm: "8px"
  md: "10px"
  lg: "12px"
  panel: "14px"
  xl: "20px"
  pill: "999px"
spacing:
  xs: "6px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  2xl: "28px"
  3xl: "36px"
  section: "80px"
components:
  button-primary:
    backgroundColor: "{colors.sash}"
    textColor: "{colors.surface}"
    typography: "{typography.ui}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.sash-2}"
  button-primary-on-dark:
    backgroundColor: "{colors.thread-bright}"
    textColor: "{colors.sash-deep}"
    rounded: "{rounded.md}"
    height: "40px"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.ui}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "40px"
  button-outline-hover:
    backgroundColor: "{colors.surface-2}"
  button-lg:
    rounded: "{rounded.lg}"
    padding: "0 22px"
    height: "48px"
  patch-node:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "8px 12px 8px 9px"
    height: "52px"
  patch-node-demonstrated:
    backgroundColor: "{colors.twill-wash}"
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "20px 22px"
  tier-tag-core:
    backgroundColor: "{colors.sash}"
    textColor: "{colors.surface}"
    rounded: "{rounded.pill}"
    padding: "0 9px"
    height: "24px"
  tier-tag-recommended:
    backgroundColor: "{colors.twill-soft}"
    textColor: "{colors.twill-ink}"
    rounded: "{rounded.pill}"
  tier-tag-pick:
    backgroundColor: "{colors.thread-soft}"
    textColor: "{colors.thread-ink}"
    rounded: "{rounded.pill}"
  filter-chip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.pill}"
    padding: "0 13px"
    height: "34px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "9px 12px"
    height: "42px"
  nav-item:
    textColor: "{colors.sash-ink-2}"
    typography: "{typography.ui}"
    rounded: "9px"
    padding: "8px 10px"
  sash-rail:
    backgroundColor: "{colors.sash}"
    textColor: "{colors.sash-ink}"
    width: "252px"
  continue-link:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "36px"
---

# Design System: DevPath

## Overview

**Creative North Star: "The Merit Badge Sash"**

A skill counts when it is earned. DevPath treats every technology as a merit-style patch whose border is stitched by evidence, and the learner's progress as a sash of those patches. A dark twill-green sash carries the shell (the navigation rail, the landing hero, the call-to-action band and the miniature sash of earned patches); everything the learner reads and works in sits on a cool stone ground and plain white work surfaces. Gold thread is the only accent and it means movement: the stitched part of a ring, the run of spine down to where the learner is, the next step.

State is drawn, not coloured. A patch's ring is dashed when untouched, partly stitched while exploring or learning, closed when practising and filled in twill with a sewn check when demonstrated; a second outer ring means evidence is attached. Tier is drawn the same way, by the patch's frame: firm for must-haves, light for good-to-haves, basted (dashed) for optional. One geometry, the stitched spine, drives the roadmap's connectors, its arrival motion and its prerequisite trace. This replaces the checkbox list and the percent bar.

The world is an Operate surface first: dense, calm, legible, one family of type. The handbook-and-sash metaphor is carried by type, palette, density and the stitch alone; there is no fabric texture, no embroidery imagery, no skeuomorphic badge art. Two rejections are confirmed: the checkbox list and percent bar that the stitch replaces, and borrowing the structure or visual design of other published roadmaps.

**Key Characteristics:**
- One family, Archivo, with its condensed width reserved for rim lettering under patch names.
- Twill-green shell, stone ground, white work surfaces, gold thread for progress and next step.
- Status by stitch form, tier by frame form, rank never by size.
- Flat patches on lightly lifted panels; only floating layers cast real shadows.
- Motion stitches: rings close, threads draw, the next patch answers once, and reduced motion keeps every state change while dropping the travel.

## Colors

A two-cloth palette: deep twill green for the shell, stone and white for the working page, with gold as thread rather than cloth.

### Primary
- **Sash Twill** (#1f3d2e): the shell. Sash rail, landing top bar and hero, CTA band, mini sash and sash strip, the primary button, the must-have tier tag, the logo roundel and the `theme-color`. Hover lifts to **Sash Twill Light** (#2a5240); toasts and on-dark button text drop to **Sash Deep** (#152b20); hairlines on the sash are **Sash Seam** (#335845).
- **Sash Inks** (#f2f0e8, #d3ddd5, #a9bcae): text on the sash, from brand word and headings, through nav items (8.5:1), to nav captions and meta (5.9:1).

### Secondary
- **Gold Thread** (#b88308): progress strokes on light grounds. Stitched ring arcs, the spine's progress run, solid threads to started patches, the next-step frame, the current stage hub, the stage stitch bar. Non-text only (3.3:1 on white).
- **Bright Thread** (#e2b23c): gold on the sash. The sewn edge of the rail (dashed, 42% opacity), stitches in the mini sash, the on-dark primary button, the avatar, focus outlines on dark.
- **Thread Ink** (#8a5d00): gold as text. "Next step" rim lettering, "you are here", the current stage name, topic list markers (5.8:1 on white).
- **Thread Wash and Edge** (#fbf2d9, #ecd9a6): the quiet gold surface behind notices, the "Pick one" tag, the "You are here" tag and the "Example progress" sample tag.

### Tertiary
- **Earned Twill** (#2e6a4c): demonstrated only. The filled patch, the complete stage hub, threads to demonstrated patches, the chosen stitch option's frame, the input caret.
- **Twill Ink** (#245a3f): earned as text, and the quiet link colour (8.0:1 on white).
- **Twill Washes** (#e3eee7, #f2f8f4, #a9cbb6): the good-to-have tag, a demonstrated patch's ground, and its frame.

### Neutral
- **Stone Ground** (#eef0eb): the page behind everything; also the segmented-control and auth-tab wells.
- **Work Surface** (#ffffff) and **Surface Two** (#f6f7f4): panels, patches, inputs; hover rows, table stage rows and empty states.
- **Lines** (#dde1da, #eceee9, #c3c9c1): panel borders, row dividers, and the strong line for inputs, optional frames and dashed route threads.
- **Inks** (#17221c, #3c4a42, #59665e): headings and names; body and descriptions; meta and captions (5.3:1 on ground).
- **Idle Stitch** (#84918a): the dashed ring and threads of anything untouched (3.3:1 on white, non-text only).
- **Core Frame** (#98a39b): the firm 1.5px frame of a must-have patch and its legend sample.
- **Danger** (#b3261e): destructive buttons, form errors and invalid fields only.
- **Focus Blue** (#1f5fd1): the focus outline on light grounds. It is deliberately outside the world so focus is never mistaken for state.

### Named Rules
**The Thread, Not Cloth Rule.** Gold is thread: strokes, frames, rules, a ring's stitched arc and small fills (the on-dark button, the avatar, a knot). It never becomes a panel or section background; the only gold surface is the pale Thread Wash on small tags and notices.

**The Twill Means Earned Rule.** A twill-green fill on a light ground means demonstrated and nothing else. If a patch, hub, knot or thread is green, the learner has proved that skill.

**The Sash Carries the Shell Rule.** Sash Twill is for chrome and for the earned-patch collection: rail, landing hero and CTA band, mini sash, primary button. Content panels are never dark.

## Typography

**Display, Body and Label Font:** Archivo (variable, self-hosted, weights 100 to 900, widths 62% to 125%), falling back to Segoe UI, system-ui, -apple-system, sans-serif.

Archivo is a grotesque with a working-sign plainness at body sizes and real weight at display sizes; its width axis gives the badge lettering without a second family. Headings tighten their tracking as they grow; body never does. Counts use tabular figures.

### Hierarchy
- **Display** (800, clamp(2.5rem, 4.6vw, 4.25rem), 1.02, -0.04em, max 12ch): the landing hero headline only, light on the sash.
- **Section** (780, clamp(1.75rem, 3vw, 2.5rem), 1.2, -0.03em, max 22ch): landing section heads and the CTA band.
- **Headline** (760, 2rem, 1.2, -0.025em): every app page h1; 2.25rem at -0.03em for a technology's name, 1.75rem for "Next step: DNS", 1.75rem for all h1s below 760px.
- **Title** (700, 1.125rem, 1.2, -0.01em): panel heads; stage hub names at 1.25rem, technology section heads at 1.0625rem.
- **Body** (400, 1rem, 1.55, measure 60 to 72ch): descriptions and reasons. Ledes run 1.0625rem in Ink Two at 66ch.
- **UI** (620, 0.9375rem, 1.2): buttons, nav items, patch names (600, 660 for must-haves, 520 for optional), filter chips at 0.875rem.
- **Label** (400 to 620, 0.8125rem): meta lines, fine print, table heads, counts. 0.75rem is the floor for running text (tier tags, sync state).
- **Rim** (640, 0.6875rem, 1.25, 0.07em, uppercase, width 72%): the lettering on a must-have patch's rim ("NEXT STEP · OPENS 3"), the pick-one note, the names in the mini sash.

### Named Rules
**The One Family Rule.** Archivo sets everything. Hierarchy comes from weight, size and tracking, never from a second face.

**The Rim Lettering Rule.** Condensed capitals sit under a patch's name as its rim, like the lettering around a badge. They are never set above a heading as a kicker, and they never appear on optional patches, which carry their name only.

## Layout

The app is a two-column frame: a 252px sticky sash rail and a main area with a 60px sticky top bar (crumbs on the left, the "Next step" pill on the right). Page content is centred at 1120px (1320px for the roadmap) with 28px top, 32px side and 80px bottom padding; 20px/16px/64px on phones.

The roadmap map is a three-column grid: patches, a 72px spine column, patches, with patches alternating left and right of the spine (300px wide, 320px at 1280px and up, 250px in the landing preview). Stages stack 36px apart, patches 10px apart. At 1280px and up a 248px stage index stands sticky beside the map; below that it becomes a twelve-cell run of hubs above it. At 760px and below the map folds to one column with the spine on the left (48px) and every fork opening to the right.

Spacing inside components runs in small steps (6, 8, 10, 12px); blocks separate by 16 to 20px in grids and 28 to 36px between sections; landing sections open with 80px. The declined Crouwel challenger's strict 4/8px module was not adopted, and the build does not hold to it.

Breakpoints: 1280px (stage index beside the map), 1100px (headers, technology aside and dashboard collapse to one column), 900px (the sash becomes an off-canvas drawer behind a menu button), 760px (single-column map, compact landing hero showing one stage of the preview).

## Elevation & Depth

Mostly flat with tonal layering: stone ground, white surfaces, Surface Two for hover and wells. Panels lift by a hairline and a soft two-part shadow; patches lie flat until hovered. Real depth is reserved for things that float over the page.

**Shadow Vocabulary:**
- **Rest** (`0 1px 2px rgb(23 34 28 / 0.05), 0 4px 12px -8px rgb(23 34 28 / 0.14)`): panels, the map controls bar, the list table.
- **Lift** (`0 2px 4px rgb(23 34 28 / 0.06), 0 12px 24px -14px rgb(23 34 28 / 0.28)`): a patch under the pointer.
- **Pressed segment** (`0 1px 2px rgb(23 34 28 / 0.1), 0 2px 6px -3px rgb(23 34 28 / 0.18)`): the selected Map/List segment and auth tab.
- **Float** (`0 30px 60px -24px rgb(0 0 0 / 0.4)` for dialogs, `0 30px 70px -30px rgb(0 0 0 / 0.55)` for the landing preview card, `0 12px 30px -14px rgb(0 0 0 / 0.5)` for toasts, `20px 0 60px -20px rgb(0 0 0 / 0.5)` for the open mobile sash).

### Named Rules
**The Patch Lies Flat Rule.** A patch has a frame and no shadow at rest; it lifts only under the pointer. Shadows describe floating, never importance.

## Shapes

Gently rounded rectangles for working surfaces and circles for everything that is a patch. Buttons and inputs take 10px, patches and nested panels 12px, panels 14px, the landing preview and CTA band 20px. Tags, chips, the continue link and the "you are here" marker are full pills. Patches, hubs, knots and the avatar are circles.

Borders carry meaning. A 1px Line frames ordinary surfaces. Patch frames encode tier: 1.5px Core Frame for must-have, 1px Line for good-to-have, 1.5px dashed Line Strong on a transparent ground for optional, 2px Gold Thread for the next step. The same three frames repeat on the landing tier cards and the filter chips' samples. Dashed lines always mean unstitched: idle rings, idle threads, the route index run, the stitch bar's track, the empty state, the sash's sewn edge.

### Named Rules
**The State By Stitch Rule.** Status is the form of the stitch (dashed, partial arc, closed ring, filled with a check, plus an outer ring for evidence) and tier is the form of the frame (firm, light, basted). Neither is ever carried by hue alone, and rank is never shown by size.

## Components

### The Patch Roundel (signature)
The stitched status ring every skill wears. A 32-unit SVG at 20 to 56px: a dashed Idle Stitch base (1.6 stroke, 2.6/2.4 dash), a Gold Thread arc (3 stroke) stitched 25% for exploring, 55% for learning, 100% for practising, then a Twill fill with a white sewn check for demonstrated and a thin twill outer ring when evidence is attached. On the sash the base turns to a faint white outline and the stitches go Bright Thread. It is decorative (`aria-hidden`); the status is always in words beside it. Earning plays one sequence: the ring closes from where it was (700ms), the patch fills (520ms from 250ms), the check is sewn (380ms from 400ms), the evidence ring fades in.

### Patch Node (signature)
A technology on the map: a white 12px-rounded row, 52px minimum, roundel at 26px, name in UI weight. Must-haves add a rim line ("OPENS 6", "PRACTISING · OPENS 6"); good-to-haves add a plain meta line once started; optional patches carry the name only. Demonstrated patches take the Twill Wash ground and Twill Edge frame. The next step gets a 2px gold frame, gold rim lettering and, once on arrival, a single gold ripple from its roundel. Hover lifts with the Lift shadow and an Ink Three frame. Tracing a prerequisite chain dims everything else to 38% and turns chain frames gold.

### Stage Hub and Spine
A 48px numbered circle on the spine ("01" to "12", tabular, 760 weight): dashed when not started, gold-framed when current, stitched by must-have share, twill-filled when complete. The spine is a dashed Idle Stitch line with a 3.5px Gold Thread run laid over it down to the current stage; threads to patches are dashed idle, solid gold once started, twill once demonstrated. Pick-one choices fork from a 14px knot instead of a box.

### Readiness Ring
A ring of stitches, one per role requirement, evidence-backed ones sewn in Gold Thread over an idle base. It always sits beside the sentence that carries its number ("1 of 15 requirements backed by evidence"); the ring itself is decorative. Sizes: 72px on the dashboard, 48px on career cards, 40px in the roadmap header.

### Mini Sash and Sash Strip
Earned patches sewn onto a piece of Sash Twill: a 12px-rounded twill panel with a dashed Bright Thread edge inset 6px, patches in an auto-filling grid with their names in rim lettering. Unearned patches on the strip are faint white outlines so the earned ones carry it.

### Buttons
Calm, firm and small-radiused. **Primary** is Sash Twill with white UI text (40px, 10px radius, 16px sides), lifting to Sash Twill Light on hover; **Outline** is white with a Line Strong frame, warming to Surface Two; **Danger** is Danger red; **Text** is bare. On the sash, Primary turns Bright Thread with Sash Deep text and Outline turns transparent with a 35% white frame. Large buttons are 48px, 12px radius, 22px sides. Active nudges down 1px; disabled is 60% opacity. Trailing arrows slide 3px on hover. A selected outline button (`is-on`) takes the Twill Soft ground.

### Chips and Tags
**Tier tags** are 24px pills in 0.75rem/660: must-have is solid Sash Twill, good-to-have Twill Soft with Twill Edge, optional a dashed Line Strong outline, pick-one Thread Wash. **Filter chips** are 34px pills carrying a miniature tier frame; pressed shows a twill check and Surface Two ground, unpressed goes transparent with its sample at half opacity. **Skill chips** are 34px white pills with a roundel, hovering to an Ink Three frame. The **here tag** is a Thread Wash pill reading "You are here".

### Inputs and Stitch Options
Inputs are 42px, white, 1px Line Strong, 10px radius, darkening to Ink Three on hover; focus is a 2px Focus Blue outline at 1px offset; invalid (after interaction) turns the frame Danger. Recording status uses **stitch options**: full-width 10px-rounded rows, each with its roundel, a name and a one-line meaning; the checked row takes a Twill frame, an inset twill hairline and the Twill Wash ground.

### Navigation
The **sash rail** is 252px of Sash Twill with a dashed gold sewn edge 5px in from its right side, the logo roundel and word at top, sentence-case group captions, and the learner and sync state at the foot. **Nav items** are 9px-rounded rows with a 1.75-stroke SVG icon; hover adds 6% white; active takes a 15% Bright Thread wash, white text and a gold icon. The **continue link** in the top bar is a white pill reading "Next step <tech>" whose frame turns gold on hover. The **segmented** Map/List switch is a Stone Ground well with a white pressed segment.

### Panels and Cards
White, 1px Line, 14px radius, Rest shadow, 20px by 22px padding (18px by 16px on phones). Panel heads pair a Title with a quiet twill link or a Label note. Empty states are dashed 12px-rounded wells on Surface Two.

### Dialogs and Toasts
Dialogs are 440px white sheets, 16px radius, 28px padding, over a 55% deep-green scrim (`rgb(14 27 20 / 0.55)`), rising 10px into place. Toasts are Sash Deep slips, 11px radius, at the bottom centre.

### Readiness Check (landing hero)
The playable card that replaced the static map preview: a white 20px-rounded sheet on the sash hero with "How close are you?", a role segmented control, and the role's must-haves as **demo chips** (40px pills with a 22px roundel; pressed takes the Thread Soft ground and a Thread frame, and the roundel stitches to practising in 560ms). Two meters sit under them: **You use** is a gold run on the dashed thread; **Proven** is a Twill run that stays at 0, because ticks are never evidence. The verdict sentence names the next step. The save button stays disabled until something is ticked. On phones the role control takes its own full-width row so no label breaks inside a segment.

### How to Prove It
On every technology page, after "What to learn": a white panel with a 1.5px dashed Thread Edge frame (a patch not yet earned), two numbered builds and a hairline-separated "What a reviewer looks for" line. Content lives in `src/proof.js`.

### Weekly Goal
A full-width panel on the overview: "This week", "n of goal steps" with a stitch bar, and the streak in words beside it. Off until the learner picks 1, 2, 3 or 5 steps a week; settings, Pause this week and Turn the goal off sit in a disclosure that stays open across re-renders. No leaderboards, ever.

### Public Profile
`/u/?h=handle`: a sash top bar with the logo and "Make your own", then a 760px column on Stone Ground: the name at display size, the handle and start month in Ink Three, a readiness panel for the target role, and **proven skill cards** (white, 1px Line, a 32px demonstrated roundel with the evidence link under the name, ellipsised). The footnote says DevPath doesn't grade the work. Only skills with an https evidence link appear.

### Progress Card
A 1200×630 PNG drawn on a canvas in the browser: Sash Twill ground, a dashed Bright Thread border inset 28px, "DevPath" in Bright Thread, the name in 800 weight, the role, "n of 15 core requirements backed by evidence" over a gold-on-dashed stitch bar, then up to two rows of twill patches with gold rims for evidence-backed skills ("+n more" after them). Nothing is uploaded.

## Do's and Don'ts

### Do:
- **Do** show status by the roundel's stitch and say it in words beside it; the roundel is `aria-hidden`.
- **Do** keep the readiness ring next to the sentence that states its count ("3 of 15 requirements backed by evidence").
- **Do** mark any preview built on synthetic progress with the Thread Wash "Example progress" tag.
- **Do** give must-have patches the most apparatus (1.5px Core Frame, rim lettering with "Opens N") and optional patches the name only.
- **Do** use Gold Thread (#b88308) for strokes on light grounds, Bright Thread (#e2b23c) on the sash, and Thread Ink (#8a5d00) whenever gold must be read as text.
- **Do** draw icons as inline 24-unit SVG strokes at 1.75 width with round caps, sized 14 to 18px, always beside a text label or an `aria-label`.
- **Do** use the Focus Blue (#1f5fd1) 2px outline on light grounds and Bright Thread outlines on the sash.
- **Do** keep state changes under reduced motion and drop only the travel: rings appear closed, fills fade, ripples and route cross-fades are removed.

### Don't:
- **Don't** show progress as a solid bar on a grey track or as a checkbox list; progress is a gold run laid over dashed thread.
- **Don't** carry status or tier by hue alone, and never show a patch's rank by its size.
- **Don't** fill a panel, section or card with gold; Thread Wash (#fbf2d9) on small tags and notices is the only gold surface.
- **Don't** use twill green fill on a light ground for anything except a demonstrated skill.
- **Don't** set condensed capitals above a heading as a kicker or eyebrow; rim lettering lives under a patch name.
- **Don't** add a second typeface, emoji, or Unicode glyphs as icons.
- **Don't** put shadows on patches at rest or use shadow to signal importance.
- **Don't** add fabric textures, embroidery imagery or skeuomorphic badge art; the stitch is drawn with strokes and dashes only.
