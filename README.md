# Spindwin

A calm, cross-platform planner: tasks, events, recurring routines and subscription renewals in one timeline, with reminders that actually reach you.

One codebase ships to **Windows** and **Android**, with a marketing site on the web.

## What it does

- **Plan fast.** Natural-language quick add ("gym every Mon/Wed 6pm") parsed into tasks and events.
- **Today / Calendar / Insights.** A focused day view, a full calendar, and charts for how time is spent.
- **Recurrence.** Daily, weekly and custom rules with per-occurrence completion.
- **Reminders and alarms.** Heads-up popup cards plus sound on desktop and mobile, including end-of-event alarms.
- **Subscription tracking.** Renewal dates for services, with brand presets.
- **Sync.** Accounts and cloud sync, so desktop and phone stay identical.
- **Command palette** and keyboard-first navigation on desktop; icon-only bottom nav on mobile.

## Stack

| Layer | Tech |
|---|---|
| App shell | [Tauri v2](https://tauri.app) (Rust) for Windows and Android |
| UI | React 19, TypeScript, Vite |
| State | Zustand |
| Dates | date-fns |
| Motion | anime.js v4 |
| Backend | Supabase (Postgres, Auth, row-level security) |
| Site | Next.js 16 on Vercel |
| Native | Tauri plugins: notification, autostart, deep-link, single-instance, tray |

## Structure

```
app/        Tauri + React client (src/ for UI, src-tauri/ for Rust and Android)
site/       Marketing site (Next.js)
supabase/   SQL migrations
brand/      Brand assets
```

## Run locally

```bash
cd app
npm install
npm run tauri dev          # desktop
npm run tauri android dev  # Android (needs the Android SDK)
```

Copy your own Supabase URL and anon key into `app/.env.local`. Signing keys and secrets are never committed.

## Status

Active development, currently v0.2.x.

## License

Spindwin is source-available under the [Functional Source License 1.1 (Apache 2.0 future license)](LICENSE.md). You can read, run and modify the code for any purpose except building a competing product or service. Each release becomes Apache 2.0 two years after it ships.
