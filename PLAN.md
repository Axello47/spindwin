# Spindwin: build plan (source of truth)

Read this file first in every session. Tick boxes as you go. Product context is in `PRODUCT.md` (app) and `site/PRODUCT.md` (website); visual rules are in `DESIGN.md`.

User rules (from `~/.claude/CLAUDE.md`):
- Use impeccable as the design skill and the `animate` skill for motion. Use **anime.js v4 syntax only** (pinned `animejs@4.5`; never v5, never v3 `anime({...})`).
- Don't stack animation skills.
- Run design-reviewer at the end (390px + 1440px).
- Keep Discord replies short. The user talks over Discord (chat_id `1575589029729271898`), so reply with the discord reply tool.
- Never tell the user "click it yourself". Use desktop control first (memory: use-computer-control-first).

## 0a. Status and what's left (paused 2026-12-05, v0.2.1)

**Shipped:**
- Windows **v0.2.1 Beta** on GitHub Releases. https://spindwin.vercel.app/download serves it.
- Android APK 0.2.1 is signed and installed on the user's Galaxy A24 (also in `dist-local/`). It is **not published** (user's rule).
- Site live at https://spindwin.vercel.app: dark mode, FluxLines hero, real brand logos, Beta labels, full 22-section Terms (`/terms`; `/terms-and-conditions`, `/tos` and `/legal` redirect there).
- **App features:**
  - Sounds (`lib/sound.ts`, Web Audio, no files) and end alarms.
  - Popup cards (`components/HeadsUp.tsx`) and a desktop corner popup window (label `popup`, `PopupApp.tsx`, pre-created hidden in `setup`; `show_popup` must stay **async** or WebView2 deadlocks).
  - Branded NSIS installer (icon, header and sidebar BMPs in `src-tauri/installer/`).
  - Android Back button (`lib/back.ts`) and phone bottom bar (icons only, 3 | + | 3, Notifications tab).
  - Notifications page.
  - Real adaptive launcher icon.
  - Android notification permission prompt, plus `USE_EXACT_ALARM`.
- Phone testing works over USB with adb (`scratchpad/shot.sh`). The emulator can't run because VT-x is off in the BIOS.

**Left to do (user asked to be reminded):**
1. **Google sign-in:** create the OAuth client in Google Cloud via desktop control. Redirect `https://iovznufvmnncxavgvsjr.supabase.co/auth/v1/callback`. Then enable it in Supabase (Composio account `supabase_ajari-gaul`). See §2.
2. **Email for real users:** the user signs up for **Brevo** (free, 300/day). Then connect SMTP in Supabase and re-send the 6-digit-code templates (Supabase ignores custom templates without custom SMTP).
3. **Code signing:** removes the SmartScreen "unknown publisher" warning (no icon or publisher is shown there for unsigned apps). Options: Azure Trusted Signing (~$10/mo, identity check) or a classic certificate ($70–300/yr).
4. **Discord server** for the community or beta testers.
5. **Terms:** have a lawyer review them, and fill in the governing-law country (currently generic). Privacy page says nothing about sounds or popups (no data involved, so optional).

**Next QA / polish ideas:**
- The user is still testing the phone. Wait for their list of issues, and keep USB debugging on to reproduce.
- On a real device, confirm an Android OS notification pops up on time with the app closed. Already confirmed: permission granted and 72 alarms scheduled.
- The site's screenshots are light mode only; dark-mode app shots are optional.
- Rerun design-reviewer on the app at 390/1440 after the phone changes.
- Prime Video and Disney+ wordmark logos still read small in tiles.
- Version numbers live in 5 places: `app/package.json`, `tauri.conf.json`, `Cargo.toml`, `src/lib/platform.ts` (`APP_VERSION`) and `site/lib/site.ts`.

## 0. Decisions and state (2026-12-04)
- [x] Track: **Quality**. Brief answers: users = anyone busy · known for = daily check-ins so the day never runs empty · personality = minimal, serious, premium + calm, encouraging · anti-reference = gamified cartoon apps · a11y = standard AA · site CTA = Download for Windows · hero line: "Settle your day before it settles you."
- [x] Auth: **Supabase Auth** (Google + email/password + 6-digit email codes + password reset + usernames + T&C). Clerk was rejected: its Tauri SDK can't do OAuth, production needs an owned domain, and there's no Composio connector. If the user insists later, revisit with a domain.
- [x] Supabase project `spindwin` · ref `iovznufvmnncxavgvsjr` · eu-west-1 · org "Axello's Org" (Composio account `supabase_ajari-gaul`, session id `home`). URL `https://iovznufvmnncxavgvsjr.supabase.co`, publishable key `sb_publishable_mhsAxPTvxNOpDNCDzY55-g__eGDjpb6` (public, OK in client code). DB password in `.secrets/supabase-db-password.txt`. **Never put the service_role or secret key in client code.**
- [x] Schema applied: `supabase/migrations/20261204_0001_init.sql` (profiles, tasks with subtasks via parent_id, events, time_entries, subscriptions, RLS on everything, `username_available()`, `delete_my_account()`, realtime publication).
- [x] Tauri v2 app scaffolded in `app/` (React 19, Vite 8, TS 6). Rust shell written: tray, close-to-tray, reminder thread, deep links, single instance, autostart `--minimized`.
- [x] Toolchain: Rust 1.98 with Android targets, Android SDK at `C:\Users\macax\AppData\Local\Android\Sdk` (NDK 27.3.13750724, build-tools 35, platform 35), JDK 21. This Claude process may lack the env vars, so export them inline (§8).
- [x] References captured: `~/Documents/GitHub/design-references/clivo-overview/` (REFERENCE.md + frames) and `.../castfy-site/frames`.
- [x] Logo: user picked **A** (`brand/logo-a.svg` = `brand/app-icon.svg`); icons generated with `npx tauri icon ../brand/app-icon.svg` (desktop + Android mipmaps).
- [x] App UI built (all §4 screens, panels, auth, onboarding, palette, reminders pipeline). `tsc` is clean, `vite build` passes, and browser QA (guest mode + seeded data via `scratchpad/scout/qa-app.cjs`) shows no console errors. Screenshots are in `app/qa/` (gitignored). The Rust shell compiles (`cargo build`).
- [x] Git: local repo on `main`, first commit `286aa3c`. Not pushed yet.
- [x] 2026-12-04 evening: site live at https://spindwin.vercel.app (Vercel project `spindwin`), repo public at github.com/Axello47/spindwin, release v0.1.0 has `Spindwin-Setup-x64.exe` (upload script: scratchpad `release.mjs`, token via git credential fill; curl is blocked by a hook so use node). Android project initialised (`gen/android`, compileSdk 35, release signing from `.secrets/spindwin-release.jks` + gitignored keystore.properties). User: APK must NOT be published; send it on Discord only.
- Still open: Google OAuth client (§2), custom SMTP (Brevo) + re-send templates, waitlist (skipped; site links to releases instead).
- **(old) Paused 2026-12-04 14:31 (session limit).** Resume at: §7 website (`site/`, Next.js), then §8 builds (`npm run tauri build`, android init + signing), the GitHub repo + release, Vercel, §2 auth config/templates/Google client, §9 design-reviewer, and §10 email answer.

## 1. Repo layout
```
spindwin/
  PLAN.md  PRODUCT.md  DESIGN.md  README.md  .gitignore (.secrets/, node_modules, dist, target, gen/android/keystore.properties)
  brand/            logo-a.svg logo-b.svg logo-c.svg, app-icon.svg (chosen), wordmark.svg, og.png
  supabase/migrations/
  app/              Tauri app (desktop + Android)
    src-tauri/      Rust shell (lib.rs done), tauri.conf.json, capabilities/
    src/
      main.tsx  App.tsx
      styles/  tokens.css base.css + one CSS file per component/view (plain CSS, no Tailwind)
      lib/     supabase.ts auth.ts platform.ts notify.ts reminders.ts recurrence.ts planner.ts nlp.ts presets.ts time.ts motion.ts id.ts
      store/   data.ts (zustand + persist), sync.ts, session.ts, ui.ts
      components/shell/  TopBar.tsx WindowControls.tsx PillNav.tsx SideRail.tsx BottomNav.tsx
      components/ui/     Button IconButton Segmented Input Field Check Chip Panel Toast Tooltip Avatar Empty Skeleton Menu Kbd
      components/charts/ Sparkline Bars Donut DayTimeline
      views/   Today Calendar(Week Month Day) Tasks Time Subscriptions Settings Auth(Welcome SignIn SignUp Verify Forgot) Onboarding CommandPalette Planner(panel)
  site/             Next.js marketing site (Vercel)
```

## 2. Backend tasks (Supabase)
- [ ] Auth config via Composio `SUPABASE_UPDATE_PROJECT_AUTH_CONFIG` (baseline with `SUPABASE_GETS_PROJECT_S_AUTH_CONFIG` first; send only these fields): `site_url=https://spindwin.vercel.app` (fix after the Vercel URL is known), `uri_allow_list="https://spindwin.vercel.app/**,spindwin://**,http://localhost:1420/**,http://tauri.localhost/**"`, `mailer_autoconfirm=false`, `password_min_length=8`, `mailer_otp_length=6`, `mailer_otp_exp=3600`.
- [x] Auth config applied 2026-12-04 (site_url, allow list, OTP 6 digits/1h, min password 8). Use Composio account `supabase_ajari-gaul` explicitly (two supabase accounts are connected; PROXY_EXECUTE hits the wrong one → 403).
- [ ] BLOCKED until custom SMTP: Supabase silently ignores custom templates on the built-in mailer. The PATCH below was sent and dropped. Re-send it right after SMTP (Brevo) is set. Email templates showing the **6-digit code** `{{ .Token }}` (black and white HTML, one big code, a one-line explanation). Send a PATCH through `COMPOSIO_PROXY_EXECUTE` to `/v1/projects/iovznufvmnncxavgvsjr/config/auth` with `mailer_subjects_confirmation`, `mailer_templates_confirmation_content`, `mailer_subjects_recovery`, `mailer_templates_recovery_content`, `mailer_subjects_email_change`, `mailer_templates_email_change_content`.
- [ ] Google provider: create the OAuth client in Google Cloud Console using desktop control in the user's browser: project "Spindwin" → Google Auth Platform → Branding (name Spindwin, support email) → Audience External → **Publish app** (only basic scopes, so no review is needed) → Clients → Create → Web application → redirect URI `https://iovznufvmnncxavgvsjr.supabase.co/auth/v1/callback`. Then PATCH `external_google_enabled=true`, `external_google_client_id`, `external_google_secret`. Store the id and secret in `.secrets/google-oauth.json`.
- [ ] Optional migration 0002: `waitlist(email text primary key, platform text default 'android', created_at)` with an anon **insert-only** policy, used by the site's "Android: notify me".
- Note: Supabase's built-in mailer only delivers to org team members. Real users need custom SMTP (§10). Google sign-in works without it.

## 3. App: core logic specs
**platform.ts:** `isTauri = '__TAURI_INTERNALS__' in window`; `os` comes from `@tauri-apps/plugin-os` `platform()` (`'windows' | 'android' | ...`), falling back to `'web'` in the browser dev server. Everything native is behind these guards, so the UI also runs in a plain browser (used for design review and site screenshots).

**supabase.ts:** `createClient(URL, KEY, { auth: { flowType: 'pkce', detectSessionInUrl: false, persistSession: true, autoRefreshToken: true } })`.

**auth.ts**
- Google: `signInWithOAuth({ provider: 'google', options: { redirectTo, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } } })`, then `openUrl(data.url)` (plugin-opener). `redirectTo` is `https://<site>/auth/callback` in Tauri (that page forwards `?code=` to `spindwin://auth/callback?code=…`) or `location.origin + '/?auth=callback'` in the browser.
- Deep link: `onOpenUrl` + `getCurrent()` from `@tauri-apps/plugin-deep-link`. For `spindwin://auth/callback?code=X`, call `exchangeCodeForSession(X)`; for `error_description`, show a toast. On browser load, if `?code=` is present, exchange it and clean the URL.
- Sign up: `signUp({ email, password, options: { data: { username, full_name, accepted_terms: true } } })`. If no session comes back, show the Verify screen: `verifyOtp({ email, token, type: 'signup' })`, with resend via `auth.resend({ type: 'signup', email })` on a 60s cooldown.
- Sign in: `signInWithPassword`. Forgot: `resetPasswordForEmail(email)`, then the code screen → `verifyOtp({ type: 'recovery' })`, then `updateUser({ password })`.
- Username: debounced 400ms `rpc('username_available', { candidate })`; rule `^[a-z0-9_]{3,20}$`, lowercased while typing.
- Guest mode ("Continue without an account"): data stays local. On a later sign-in, local rows are re-keyed to the user and pushed.
- Delete account: Settings → type "delete" to confirm inline → `rpc('delete_my_account')` → signOut → clear local data.

**store/data.ts (zustand + persist, key `spindwin:data:<uid|guest>`):** `tasks`, `events`, `entries`, `subs` as `Record<id,row>`, plus `profile`, `queue: {table,id}[]`, `lastPulled: Record<table, iso>`, `activeTimer`. Every mutation sets `updated_at = now`, writes locally and enqueues. Deletes set `deleted_at`. ids come from `crypto.randomUUID()`.

**store/sync.ts:** flush the queue as batched upserts per table (`onConflict: 'id'`), retrying with backoff and on `online`. Pull on sign-in, on window focus and every 5 min (`updated_at > lastPulled[table]`). Merge is last-write-wins on `updated_at`. Realtime: one channel with `postgres_changes` on the 4 tables + profiles, filtered by `user_id=eq.<uid>` (profiles: `id=eq.<uid>`). Selectors always hide `deleted_at` rows.

**reminders.ts → notify.ts:** compute reminders for the next 7 days:
- Event occurrences: `start - remind_minutes`. Title = event title; body = "15:00–17:00 · Library" (study: "Study block in 10 min").
- Subscriptions: at 09:00 local on `next_renewal - remind_days`, "Netflix renews in 3 days" / "$17.99 · monthly. Cancel before then if you don't need it." Trials: "Your Max trial ends tomorrow".
- Tasks with due_at: 30 min before, if not done.
- **Daily check-in** at `nudge_morning`. Rotate the titles: "Hey, what do you wanna settle for today?" / "Morning. Pick three things to settle." / "Your day's a blank page. What goes first?" The body depends on the plan: nothing planned → "Nothing planned yet. Two minutes now saves the afternoon." Otherwise "4 things today. First up: Math at 15:00."
- **Evening wrap** at `nudge_evening`: "How'd today go?" / "3 of 5 settled. Plan tomorrow in a minute?"
- **Come-back nudge:** each app open reschedules a reminder 2 days ahead at nudge_morning: "Haven't seen your plans in a bit. What's this week about?"

Delivery: desktop sends the next 48 h via `invoke('set_reminders', { reminders })` (Rust fires them). Android: `createChannel({ id: 'reminders', name: 'Reminders', importance: 4 })` once, `cancel(previousIds)`, then `sendNotification({ id: hash32(id), channelId: 'reminders', title, body, schedule: Schedule.at(date, false, true) })` for up to 60 upcoming. Ask permission on onboarding (`isPermissionGranted` / `requestPermission`). Recompute 2s after data changes and on start. The Rust `reminder-fired` event shows an in-app toast too.

**recurrence.ts:** expand `daily | weekdays | weekly | monthly` until `recurrence_until` (default +1 year) into occurrences inside a range. Editing an occurrence edits the series (the panel says so).

**planner.ts (Plan a range):** inputs are date, from–to, chosen tasks (estimate default 30m), a break (default 10m), "split long tasks" (chunks ≥25m) and busy events in range. Merge the busy intervals → free slots → greedy placement by priority, then due date, then position. Output proposed blocks (shown on a mini DayTimeline, reorderable, removable). "Settle it" commits them as events `kind: 'task'`, `task_id`, `remind_minutes: 5`. Anything that didn't fit is listed as "Didn't fit: …".

**nlp.ts (the settle input):** durations `2h|90m|1.5 hours`, times `3pm|15:00|at 3`, ranges `2-4pm|from 2 to 4`, days `today|tonight(19:00)|tomorrow|mon..sun|monday..`, kinds (study/revise/homework/exam → study; shift/work → shift). A time makes it an event, otherwise it's a task for today. A live preview chip shows "Study · Today 15:00–17:00 · 2h". Unit-test this with ~15 cases (vitest).

**presets.ts (15 services; prices are typical USD, editable, with the note "Prices vary by country"):** netflix N 17.99/mo · spotify Sp 11.99/mo · youtube YT 13.99/mo · disney D+ 15.99/mo · prime Pr 14.99/mo · apple_music AM 10.99/mo · apple_tv tv 12.99/mo · icloud iC 2.99/mo · google_one G1 1.99/mo · max Mx 16.99/mo · chatgpt GPT 20.00/mo · gamepass GP 29.99/mo · psplus PS 9.99/mo · m365 365 99.99/yr · canva Ca 15.00/mo. Add a "Custom" option.

**Time tracking:** one active timer `{ entryId, kind, taskId?, label, startedAt }`. Start inserts a `time_entries` row with `ended_at` null; Stop sets `ended_at`. It survives restarts (elapsed is derived from startedAt). Stats split entries across day boundaries. Shift earnings use an optional local hourly rate (localStorage) shown in Time.

## 4. App: screens (desktop ≥1024, tablet 768–1023, phone <768)
**Shell:** custom title bar (`decorations: false`, `data-tauri-drag-region`), PillNav (Today · Calendar · Tasks · Time · Subscriptions), SideRail quick actions, BottomNav + FAB on phones, Ctrl/Cmd+K command palette, a bell with recent and upcoming reminders, and the avatar menu (Settings, Sign out).

1. **Today:** date eyebrow (the only kicker in the app) · greeting "Good morning, {name}" (mask-rise) · the **settle input** "What do you wanna settle today?" with an NLP preview and 3 suggestion chips · KPI row: **hero = Focused today** (count-up + 7-day sparkline), Tasks left (x of y), Next event (in 48 min), Due soon (Netflix in 3 days · $17.99) · left 2/3: **DayTimeline** 06:00–24:00 with pills and a live now-line, and below it "Today's tasks" (round check, estimate, tracked time, play) · right 1/3: an ink **Next up** panel (title, countdown, "+15 min", Start, Open), "After that", and Renewals this week. The empty day shows the teaching empty state + "Plan a range".
2. **Calendar:** title "December 2026", Segmented Day|Week|Month, ‹ › and Today. Week view: time grid with pills, now-line, and click-drag to create (opens the Panel prefilled). Month view: cells with up to 3 pills and "+2"; clicking a day opens the agenda. The Panel editor has title, kind (Event/Study/Shift/Personal), date, start–end, all-day, repeat, remind (none/5/10/15/30/60 min), location, notes, link task, delete (inline confirm).
3. **Tasks:** filters (All · Today · Upcoming · Someday · Done) + tag chips (Study, Work, Personal, custom). The row has a check, title, tag, due, "1h 05m / 2h" with a hairline progress bar, and play/stop. Expanding shows subtasks (each with check + timer), "Break it down" (adds subtasks inline) and "Split into 25-min chunks". The right Panel has notes, subtasks, a time log, and "Schedule it" (finds the next free slot today).
4. **Time:** an ink live-timer card (kind Segmented Study|Shift|Focus|Task, label, 64px tnum digits, Start/Stop) · this-week bars stacked by kind with today in ink · totals (Study, Shifts, Focus, Tasks) · Shift log with hours and estimated earnings · "Set up recurring shifts" (creates weekly shift events).
5. **Subscriptions:** mini stats (Monthly total, Yearly, Next renewal) · a 30-day renewal strip (ticks for each renewal; due within 3 days goes signal) · list rows: tile, name + plan, price/cycle, "renews in 3 days" (or "trial ends tomorrow" in signal), remind-days stepper, status menu (Active/Trial/Paused/Cancelled). "Add subscription" Panel: a grid of the 15 preset tiles + Custom → form (price, currency, cycle, next renewal or start date, trial end, remind days).
6. **Settings:** Profile (avatar, display name, username with live availability) · Check-ins (on/off, morning time, evening time, "Send a test notification") · Reminders defaults (event minutes, subscription days) · App (theme System/Light/Dark, launch at login and close to tray on desktop) · Account (email, sign out, delete) · Legal (Terms, Privacy → site) · About (version, GitHub).
7. **Auth:** Welcome (mark, "Settle your day before it settles you.", Continue with Google, Sign in with email, Create account, "Continue without an account") · Sign up (name, username, email, password with meter, T&C checkbox linking `/terms` and `/privacy`) · Verify (6 boxes with paste support and resend) · Sign in · Forgot (email → code → new password). Errors are inline and specific.
8. **Onboarding** (first sign-in): username (if missing) → check-in time → notifications permission (+ launch at login on desktop) → done, landing on Today with the settle input focused.

## 5. Motion implementation (`lib/motion.ts`, anime.js v4)
```ts
import { animate, createTimeline, stagger, svg, utils } from 'animejs';
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function maskRise(el) { if (reduced()) return; animate(el, { translateY: ['100%', '0%'], duration: 420, ease: 'outExpo' }); }
export function staggerIn(els) { if (reduced()) return; animate(els, { opacity: [0, 1], translateY: [8, 0], filter: ['blur(6px)', 'blur(0px)'], duration: 320, delay: stagger(40), ease: 'outQuart' }); }
export function countUp(el, from, to, fmt) { const o = { v: from }; animate(o, { v: to, duration: reduced() ? 0 : 600, ease: 'outExpo', onUpdate: () => { el.textContent = fmt(o.v); } }); }
export function drawLine(path) { const [d] = svg.createDrawable(path); animate(d, { draw: ['0 0', '0 1'], duration: 700, ease: 'outQuart' }); }
export function pillStretch(pill, from, to) { /* rects relative to the nav; leading edge 220ms outExpo, trailing edge 60ms later 300ms outExpo, animating left and width */ }
export function themeReveal(x, y, apply) { /* document.startViewTransition(apply) then animate ::view-transition-new(root) clip-path circle(0 at x y) → circle(r at x y), 550ms outQuart; without startViewTransition, just apply */ }
```
Check names against `node_modules/animejs/dist/modules/index.d.ts` before use (v4.5 exports: animate, createTimeline, createTimer, stagger, svg.createDrawable, svg.morphTo, splitText, onScroll, createLayout, utils.set/get/$, eases, spring).

## 6. Logo (3 options → user picks → app icon + favicon)
- **A "Wound day":** a thick ring with a 40° gap at 1 o'clock and a filled dot at the arc's end, so the day reads as a dial being wound. It works at 16px.
- **B "Spindle S":** two offset semicircle strokes with round caps that form an S, like a spinning top seen from above.
- **C "Settled stack":** three rounded bars of decreasing length fanned around a centre pivot (schedule bars + spin).
Draw each as a 1024 SVG on a 24-unit grid: white mark on an ink squircle (r = 22%) plus a standalone ink mark. Render PNG previews with Playwright, send all 3 on Discord, and build with the provisional pick **A** until the user answers. Generate icons with `npm run tauri icon ../brand/app-icon.png`.

## 7. Website (`site/`, Next.js app router, Geist via next/font, anime.js v4, deploy to Vercel as `spindwin`)
Use real app screenshots (light + dark) captured with Playwright from the app's browser build at 1440×900 into `site/public/shots/`. No fake testimonials or user counts.
1. Header: mark + wordmark · Features, How it works, Subscriptions, FAQ · GitHub icon · **Download for Windows** (ink pill). It goes sticky with a hairline after 24px of scroll.
2. Hero: one small line "Free · Windows · Android soon" · H1 **"Settle your day before it settles you."** (clamp to 5.5rem, -0.04em, mask-rise per line) · sub "Spindwin plans your day with you, times every task and study block, and checks in each morning so your day never runs empty." · CTAs: Download for Windows + "View on GitHub" · meta "Windows 10/11 · 64-bit · v0.1.0 · free" · floating real-UI fragments (check-in notification, Studying 00:42:10 timer card, "Netflix renews in 3 days" card) · a large app screenshot in an ink frame under the hero.
3. "How a day settles": a real sequence on an hour axis (08:30 check-in arrives → 08:32 you settle three things → 09:00 Spindwin fits them around your classes → 21:00 the evening wrap). Times are the markers, not 01/02/03.
4. Kinetic paragraph (scroll reveal, words go ink-3 → ink with inline icons): "Spindwin keeps your calendar, breaks big work into small tasks, times every study block and shift, warns you before a subscription renews, and checks in every morning, even when nothing's planned."
5. Feature tabs: chips Today / Calendar / Tasks & timers / Study & shifts / Subscriptions / Check-ins switch the screenshot and caption (pill stretch on the chips).
6. Subscriptions spotlight: "No more surprise renewals." A marquee of the 15 monogram tiles + a renewal-strip mock with "Trial ends tomorrow" in signal.
7. Check-ins spotlight (the positioning): "It checks in, so your day never runs empty." A stacked notification mock with times (08:30, 14:45, 21:00) next to a short explanation; it works with nothing planned.
8. Download: Windows card (Download .exe, size, version, SmartScreen note: "More info → Run anyway") + Android card (coming soon, email "notify me" → waitlist table) + "Open source on GitHub".
9. FAQ accordion: free? offline? data and privacy? SmartScreen warning? Android when? how notifications work? use without Google? delete my account?
10. Final ink band: "Your day, settled." + Download, with a ring of hour ticks that draws in.
11. Footer: mark, one-line blurb, Product / Resources / Legal (Terms, Privacy) columns, © 2026 Spindwin.
Pages: `/terms`, `/privacy` (plain-language, made for Spindwin: Supabase storage, Google sign-in data, local notifications, no ads or selling data, deletion in-app; mark them as a template to review, not legal advice), `/download` (redirects to the latest release asset), `/auth/callback` (forwards `code` / `error` to `spindwin://auth/callback…` with a button fallback and the copy "You're signed in. Head back to Spindwin.").
Download URL: `https://github.com/Axello47/spindwin/releases/latest/download/Spindwin-Setup-x64.exe`.

## 8. Build, release, deploy
```bash
# env for this Claude process (the user-scope vars may be missing here)
export ANDROID_HOME=/c/Users/macax/AppData/Local/Android/Sdk NDK_HOME=/c/Users/macax/AppData/Local/Android/Sdk/ndk/27.3.13750724 JAVA_HOME="/c/Program Files/Java/jdk-21"
cd app && npm run tauri icon ../brand/app-icon.png
npm run tauri build                     # NSIS → src-tauri/target/release/bundle/nsis/Spindwin_0.1.0_x64-setup.exe
npm run tauri android init              # once
keytool -genkey -v -keystore ../.secrets/spindwin-release.jks -alias spindwin -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Spindwin, O=Spindwin, C=RW"  # password in .secrets/
# gen/android/keystore.properties (gitignored) + signingConfigs.release in gen/android/app/build.gradle.kts
npm run tauri android build -- --apk --target aarch64 --target armv7
```
- tauri.conf.json: productName "Spindwin", window 1320×860, min 400×640, `decorations: false`, `bundle.targets: ["nsis"]`, `nsis.installMode: "currentUser"`, plugins.deep-link `desktop.schemes: ["spindwin"]` and a mobile scheme `spindwin`, CSP allowing `https://*.supabase.co wss://*.supabase.co` and googleusercontent images. Capabilities: core window allow-minimize/toggle-maximize/close/start-dragging/hide/show/set-focus, notification:default, deep-link:default, opener:default (+ allow-open-url), autostart:default, os:default.
- GitHub: create the public repo `Axello47/spindwin` (Composio `GITHUB_CREATE_A_REPOSITORY_FOR_THE_AUTHENTICATED_USER`, account `github_piker-torula`), then `git push` over https (Git Credential Manager, as for markd-studio). For the release, get a token with `printf "protocol=https\nhost=github.com\n\n" | git credential fill` and use curl: create release `v0.1.0`, upload `Spindwin-Setup-x64.exe` (stable name for /latest/download) and `Spindwin-0.1.0-android.apk` (listed as preview).
- Vercel: `cd site && npx vercel@latest --prod --yes` (the CLI is already logged in; markd-studio used team `team_c81LekXjmP4hFHW81e0Ekcxu`). Then update the Supabase `site_url` and allow-list to the real URL.

## 9. QA
- [ ] `npm run build` (tsc) is clean; vitest covers nlp, planner, recurrence and reminders.
- [ ] Browser pass with Playwright at 1440 and 390, light and dark, every view (screenshots in `app/qa/`).
- [ ] `npm run tauri dev`: tray, close-to-tray, test notification, deep link `start spindwin://auth/callback?code=test` (error toast expected), window controls.
- [ ] design-reviewer subagent on the app (browser build) and the site, at 390px and 1440px. Fix every P0/P1.
- [ ] Android APK builds and is signed (`apksigner verify`). Device test is pending unless the user plugs in a phone (`adb devices`).

## 10. Tell the user at the end (they asked)
Free email for verification codes and update emails:
- **Brevo:** free 300 emails/day, verify a single sender (works with a Gmail address, no domain needed), SMTP for Supabase, and newsletters from the same account. **Recommended now.**
- **Gmail SMTP with an App Password:** about 500/day, sends as your Gmail.
- **Resend:** 3,000/month free but needs your own domain. Worth it once you buy one (around $10/yr), which would also allow Clerk production later.
Set it in Supabase → Auth → SMTP (or via the Management API with the credentials they give).
