# Spindwin Design System

References: Talmo (`~/Documents/GitHub/design-references/talmo-studio-planner/DESIGN.md`) for the monochrome system and Clivo (`.../clivo-overview/REFERENCE.md`) for layout and motion. They are inspiration only: rebuild the ideas, don't copy components.

## 1. Theme

Pure monochrome ("Vercel pure black monochrome" restraint) with **one signal red** used only for state: a live timer, something due today, a trial ending, a destructive action. The red never decorates.

Scene: someone settles their day at a desk in daylight, and checks tomorrow in a dim room at night. So the theme follows the system by default, with a manual toggle that uses a circular reveal.

## 2. Color tokens (OKLCH, chroma 0 neutrals)

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `oklch(0.948 0 0)` | `oklch(0.155 0 0)` | app canvas |
| `--surface` | `oklch(1 0 0)` | `oklch(0.205 0 0)` | cards, panels |
| `--surface-2` | `oklch(0.968 0 0)` | `oklch(0.245 0 0)` | inputs, segmented track, hover |
| `--surface-3` | `oklch(0.925 0 0)` | `oklch(0.29 0 0)` | pressed, selected rows |
| `--ink` | `oklch(0.175 0 0)` | `oklch(0.965 0 0)` | text, the black element |
| `--ink-2` | `oklch(0.40 0 0)` | `oklch(0.80 0 0)` | secondary text |
| `--ink-3` | `oklch(0.50 0 0)` | `oklch(0.68 0 0)` | meta text (≥4.5:1 on surface) |
| `--line` | `oklch(0.895 0 0)` | `oklch(0.30 0 0)` | hairlines |
| `--line-2` | `oklch(0.80 0 0)` | `oklch(0.40 0 0)` | input borders, focus rings base |
| `--hero` / `--on-hero` | ink / surface | `oklch(0.965 0 0)` / `oklch(0.175 0 0)` | the one black card (inverts to white in dark) |
| `--signal` | `oklch(0.545 0.19 29)` | `oklch(0.66 0.19 29)` | live / due / destructive only |
| `--signal-soft` | `oklch(0.545 0.19 29 / 0.10)` | `oklch(0.66 0.19 29 / 0.16)` | due-row tint |

Kinds (event/study/shift/task/personal) are told apart by **icon and pattern, not colour**: study = solid ink pill, shift = outlined pill with a diagonal hatch, event = surface pill with an ink border, personal = surface-2 pill, task block = dashed border.

## 3. Typography

One family, chosen deliberately: **Geist** (variable, `@fontsource-variable/geist` in the app, `next/font` in the site). It is calm, exact and precise (think Swiss railway clock, Braun alarm clock), with true tabular figures for timers.

App scale (fixed rem, 1.2 ratio), with `font-feature-settings: "tnum"` on every number:
- 12/16 · 500: meta, tooltips, tiny captions
- 13/18 · 450: secondary UI
- 14/20 · 450: body and UI (the default)
- 16/24 · 500: lead, panel titles
- 20/26 · 600: section titles
- 28/32 · 600 (-0.02em): page titles
- 40/44 · 600 (-0.035em): the Today greeting (mask-rise reveal)
- 34/36 · 600 (-0.03em): KPI numbers
- 64/64 · 500 (-0.04em, tnum): the live timer digits

Site: fluid `clamp()` headings, ≥1.25 ratio, H1 max 5.5rem at -0.04em, `text-wrap: balance` on h1–h3.

## 4. Shape, space, depth
- Radius: cards 20px · panels/sheets 24px · inputs 12px · chips 10px · pills and nav 999px · the rail is a 999px capsule.
- Spacing (4px base): 4, 8, 12, 16, 20, 24, 32, 40, 56, 80.
- Depth: hairline borders do most of the work. Floating layers (rail, menus, toasts, sheets) use `0 1px 0 oklch(0 0 0/.04), 0 12px 32px -12px oklch(0 0 0/.18)`. There are no glass effects.
- Z scale: base 0 · sticky 10 · rail 20 · dropdown 30 · sheet-backdrop 40 · sheet 50 · toast 60 · tooltip 70.

## 5. Components (every one has default / hover / focus-visible / active / disabled / loading)
- **Top bar (desktop, 64px, the drag region):** logo mark + wordmark · centred **stretch-pill nav** (Today, Calendar, Tasks, Time, Subscriptions) · right: search (Ctrl K), theme, bell, avatar, then window controls (minimise, maximise, close). The close button turns signal red on hover.
- **Side rail (desktop):** a floating ink capsule, 60px wide, with quick actions (Quick add, Start timer, New event, Plan a range, Add subscription), Settings at the bottom, and a tooltip pill on hover.
- **Bottom nav (Android / under 768px):** a floating pill with 5 icons and the stretch pill. A centre FAB (+) opens quick add. It respects the safe-area insets.
- **Buttons:** primary = ink pill (40px), secondary = surface pill with a 1px line-2 border, ghost = text, icon = 40px circle. Destructive actions confirm inline, never with a modal first.
- **Segmented control:** a surface-2 track with a sliding surface thumb (the same stretch motion as the nav).
- **Round check:** a 20px circle. Checking fills it with ink and draws a white tick; the row title gets a drawn strike line.
- **KPI card:** a 136px-high card with a label, a big tnum number and a caption, plus a ↗ circle button. Exactly one card per row is `--hero`.
- **Timeline pill:** fully rounded, with a leading kind icon, the title and a time. It is drawn on an hour axis, and a **now-line** (1px ink with a dot and an HH:MM label) moves every minute.
- **Panel (side sheet):** slides in from the right on desktop and becomes a bottom sheet under 768px. It's used for create/edit instead of modals.
- **Toast:** an ink pill at the bottom centre that stacks, always has Undo when the action is reversible, and lasts 5s.
- **Empty states teach:** "Your day's wide open. What do you wanna settle?" with 3 suggestion chips.
- **Skeletons:** surface-2 blocks (no spinners) while data loads.
- **Service tile (subscriptions):** a 40px rounded square with the service's monogram (for example "N", "Sp", "YT") set in Geist 600, ink on surface-2. No third-party logos.

## 6. Motion (anime.js v4 only, e.g. `import { animate, createTimeline, stagger, svg, utils } from 'animejs'`)
The feel is quick, confident and never bouncy. Product transitions run 150–250ms; signature moments may reach 450ms. Easing is `outExpo` / `outQuart`. Content is visible by default and motion only enhances it. Under `prefers-reduced-motion`, everything becomes an instant change or a 120ms crossfade.

| Moment | Spec |
|---|---|
| Nav pill stretch | Measure the old and new item rects. The leading edge moves first (220ms outExpo) and the trailing edge follows after a 60ms delay (300ms outExpo). The same motion drives segmented controls. |
| View change | The outgoing view drops to opacity 0.0 over 120ms. The incoming title does a **mask-rise** (translateY 100%→0 in an overflow-hidden wrapper, 420ms outExpo); cards and rows go `opacity 0→1, y 8→0, blur 6→0` over 320ms with a 40ms stagger. Total time stays under 600ms and input is never blocked. |
| Numbers | Count up from the previous value (or 0) over 600ms outExpo, using tabular figures so nothing jitters. |
| Charts | Lines draw with `svg.createDrawable` (700ms) or grow from a flat baseline; bars scaleY from 0 with a 40ms stagger; the current day is the ink bar. |
| Theme toggle | A View Transition with a `clip-path: circle()` reveal from the toggle button, 550ms outQuart. |
| Check a task | Circle fill 140ms, tick draw 180ms, strike line 200ms. If "hide done" is on, the row collapses after 600ms. |
| Timer | The play icon morphs to a stop square (160ms). The live dot is a static signal-red dot (no pulsing), and the digits tick. |
| Panels | Slide in from the right, x 24→0 + fade, 260ms outQuint, with the backdrop fading to 30%. |
| Toasts | y 16→0 + fade, 220ms. Stacked toasts scale 0.96 per step behind. |

## 7. Iconography
Lucide icons at a 1.75 stroke width, 18px in UI and 20px in the rail. There are no emoji in the UI chrome.

## 8. Logo
Three directions are in `brand/` (see PLAN.md §6). The app icon is the mark in white on an ink squircle, and the wordmark is "spindwin" in lowercase Geist 600 at -0.04em.
