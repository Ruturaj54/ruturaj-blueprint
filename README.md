# Ruturaj Blueprint

A planning app I built for my own daily use. It turns a long study plan into a timetable for each day, tracks what actually got done, and sends the plan to my phone by email and push notification. It installs on a phone's Home Screen as a PWA.

## What it does

- **My Day:** today's study blocks and tasks, built from the plan. Ticking a task logs it; marking it "not done" keeps it on the day's score and brings it back first tomorrow.
- **Focus mode:** one task at a time, with a timer stored as timestamps so it survives a locked phone or a reload.
- **Day edits:** move a block, skip one, or push a task to tomorrow, without touching the usual routine.
- **Sheets:** a DSA problem sheet with spaced re-solves and a system design topic list, each fed into the day's plan.
- **Score and progress:** the day's score counts planned work that got done.
- **Email and push:** two short emails a day, morning and evening, built from the day's plan, and a web push notification as each study block starts.

## Architecture

```mermaid
flowchart LR
    app["React PWA<br/>(phone or browser)"] -- "sync (shared passphrase)" --> sync["Netlify Function: sync"]
    sync --> blobs[("Netlify Blobs<br/>state, send logs")]
    cron["Scheduled functions<br/>email and push, every 15 min"] --> blobs
    cron --> engine["Shared planning engine"]
    app --> engine
    cron --> smtp["Email (SMTP)"]
    cron --> push["Web Push"] --> sw["Service worker"]
```

- **One engine on both sides.** `scripts/gen-engine.mjs` bundles the planning engine from `src/engine/` into `netlify/functions/_shared/engine.mjs`, so the app, the emails and the notifications always compute the same day.
- **Local first.** The app renders from a localStorage copy at once and syncs to Netlify Blobs; edits made before the first pull settles are replayed onto the newer server copy rather than overwriting it.
- **Sends that can't duplicate.** Each scheduled run claims its email or push in a log in Blobs before sending, so a retry never sends twice and a missed window never sends late.
- **Explicit time zone.** All dates are computed in IST, and a planning day runs from 04:00 to 04:00 so late-night work counts for the day it belongs to.
- **Small, guarded surface.** One shared passphrase protects the store (compared in constant time); the service worker handles push and clicks only, with no caching.

## Stack

Vite, React 18, TypeScript (strict), Tailwind CSS v4, Radix primitives, Framer Motion, lucide-react. Backend: Netlify Functions with `@netlify/blobs`, `nodemailer` and `web-push`. No database server.

## Run it

```bash
cd ruturaj-site
npm install
npm run dev          # the UI
npm run typecheck
npm run verify       # engine checks
npm run test:mail    # renders the emails against fixtures
```

The functions run on Netlify (or locally through the Netlify CLI). Their environment variables are listed in `ruturaj-site/.env.example`.

The engineering rules and the design system live in [CLAUDE.md](CLAUDE.md) and [design.md](design.md).
