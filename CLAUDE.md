# Ruturaj Blueprint — engineering rules

Personal career-execution OS for Ruturaj Dharne. Static SPA on Netlify free tier.
**Day 1 is whatever date he pressed "Start Day 1"** (`state.program.startedOn`); never
hard-code a calendar start. The programme has two phases: **Surprise Prep** (the Amazon
SDE-1 tracker, studied before any interview call; default 28 days, configurable,
extendable; internal ids stay `amazon`) and then the **general roadmap**, whose Day 1 is
the date prep was marked complete and whose length runs to the switch target
`TARGET_DATE` (28 Feb 2027). During prep the after-dinner lecture block holds the next
Apna College module (`src/engine/lecture.ts`). A mission day runs 04:00→04:00 IST
(`DAY_START_HOUR`), so anything after midnight belongs to the day before.
Timetable: `src/data/routine.ts` driven by `Settings` (settings v5, his day from 2 Dec
2026): wake 07:45, run and exercise 08:00–09:00, bath and breakfast, leave at 10:00
(at the office by 10:15) and out at 17:00, block 1 17:30–19:30 (AI track), a 15-minute
break, 19:45–20:30 a second Apna session while Course 1 is open (`eve-ai`, he asked for
it on 1 Dec 2026) and system design once it is done (`eve-design`), protein dinner to
21:00, block 2 21:00–23:00 (Java DSA, then the DSA sheet in its last 45 minutes), walk
and a call home to 23:45, revise and plan, lights out at 00:00 (7 h 45 of sleep). The
midnight block is gone for the sleep. Saturday afternoon is two hours of system design;
Sunday has a timed DSA-sheet hour. Every run is in the morning; a weekday whose morning
was missed can move its run to after block 1, in place of the break and the 19:45
session (`exerciseOverrides[date] = 'evening'`), and any day can be a planned rest
(`'rest'`). Routine `when` takes one condition or a list that must all hold.

**Day 1 is Saturday 5 Dec 2026 (epoch 10)**, as he asked that evening after a day of
freelance and office work with no study (epoch 9 had made it Thu 3 Dec): day logs
before it are cleared; course ticks, the sheets, the tracker and real-life records are
kept. Every copy (the Home Screen app keeps its own storage, a browser left closed, a
mail before any device synced) restarts with Day 1 on 5 Dec (`EPOCH_DAY1`,
`freshForNewEpoch(…, day1)`; `verify-day` replays epoch 9 with day1 passed explicitly,
`verify-dec5` checks epoch 10). A weekend restart (`kickoffFor`) gets its own timetable:
from noon to 45 minutes before dinner the afternoon kickoff; from dinner to 75 minutes
before lights out a late one (`kick-late`: one 90-minute lecture block `k-late`, a whole
Apna module, starting no later than 105 minutes before lights out, then the night routine
`k-late-plan` to lights out, sleep to the next day's wake-up); later than that, nothing,
and tomorrow is the start.

**Weekend time that is his** (`src/data/places.ts`, dressed into the day by
`dressSlots` in `src/data/day-labels.ts`): real public places near Baner and Pashan
(temples, hills, the lake, hangouts), distances labelled our own rough estimates. The
Saturday run and the Sunday walk get a quiet spot of his own; the free slots
(`sat-free`, `sun-free`, "Your time · friends") get a place for friends: a close, lit
hangout for the usual after-dark hour, a ride only when the slot is three hours or more,
Sinhagad and Mulshi only as holiday mornings. The Sunday startup block is one hour
(17:30–18:30) so the friends slot exists; study minutes are untouched. `WeekendCard`
shows it on My Day from Friday to Sunday. Every place that reads a day's slots goes
through `dressSlots` (it wraps `withDinner`).

**The daily stack** (`stackHabits` in `src/data/health.ts`): on waking, a protein shake
after the run, and a night supplement with warm milk at the last block. The routine says
"morning supplement" / "night supplement"; his own names are private settings
(`stackMorning`, `stackAfterRun`, `stackNight`, edited under Fitness, Daily habits) and
never appear in source (`verify-dec5` greps for them). Push reminders `stack:am` and
`stack:run` fire at the wake and breakfast slots only while unticked; the day close adds
the night one and "arm the alarm". The app records; it never sets a dose.

**Times are 12-hour wherever he reads them** (the app, both mails, notifications):
`formatClock` / `formatClockRange` in `src/engine/clock.ts`. Data, settings and the
engine stay "HH:MM"; copy with a fixed time says "5:30 PM", never "17:30".

**Since 29 Nov 2026 (epoch 7) surprise prep is paused, not finished**
(`program.amazonPausedOn`): the courses are the daily programme and prep resumes in
one tap with every log intact. Since 30 Nov 2026 it is out of the navigation (the
tracker opens from Settings); its LeetCode problems are the **DSA sheet**. **The courses
are the default programme**: a blank copy defaults to them (`DEFAULT_PROGRAM.phase`
'general'), Start Day 1 starts them with prep paused (`startProgram`), and only the
resume button in Settings turns prep back on. On 3 Dec 2026 prep came back on his phone:
an untouched copy (migrated, no timestamp) was wiped by the next epoch as if never
written; `freshForNewEpoch` now wipes only a truly blank blob, and the one-off
`2026-12-03-courses-not-prep` paused prep again where it had come back. A
weekend-afternoon restart turns the rest of that day into study blocks
(`program.kickoff`). A weekday never does: block 1 stays at 17:30 whenever the app is
opened (`weekdayRestart`; a stored one is ignored, as on 1 Dec 2026, when one copy first
opened at 16:45 and another at 18:15).

**The day is editable, the usual day is not touched.** `state.dayEdits[date]`
(`src/engine/day-edit.ts`) holds one day's changes: a block's new start (the block
before it ends there; every day is a chain of touching blocks), skipped blocks (time
kept, nothing placed), and moved tasks (into another block, placed whole before the
planner fills the rest, or `'tomorrow'`: off that day's plan and score, carried first
the next day), plus a shifted evening for a freelance call (`shift`: 30, 45 or 60
minutes; block 1 and everything after it start that much later, the block before it
stretches, lights out moves; Edit day, "Freelance call this evening?") and a blocked-out
time (`busy`: a company dinner or a meeting; blocks it overlaps are cut, one that holds
it whole is split, it shows as its own entry, and what no longer fits continues
tomorrow). Changes he asks for on a given day can ship as one-offs (`src/lib/one-off.ts`):
applied once on or before that date, recorded in `state.applied` so an undo sticks; 3 Dec
2026 (no run, company dinner 7–9 PM) is the first. Always ask for a date's timetable
through `scheduleFor` / `slotsFor`
(`src/engine/day-plan.ts`) so the app, Focus and both mails see the same edited day.
The planner's budgets ignore edits: an edit changes when, not how much.

**The alarm** (`#/alarm`; rules in `src/engine/alarm.ts`, the phone side in
`src/lib/alarm-device.ts`, voice in `src/lib/speech.ts` and `src/engine/voice.ts`, bedside
state in `src/lib/alarm-controller.ts`, screens in `src/components/alarm/`): up to eight
times, any time of day (default 7:30, 7:35, 7:40, 7:45 AM), plus quick one-off alarms
(20 min, 30 min, 1 h). A web app cannot ring a phone it is not open on and cannot pierce
Silent or Focus with a notification, so it works as bedside mode. "Arm the alarm" (a tap)
starts one media player on a 25 Hz keep-alive no speaker can play and schedules the ring
on the Web Audio clock for each alarm in the next 36 hours, so it starts on time even when
the page's timers are asleep; at the alarm the same player switches to the ring and the
scheduled copy is dropped once it plays. One player only (5 Dec 2026): two media elements
can pause each other on iOS. Everything that needs the tap (the player, the audio clock's
unlock) starts before the first await. On Saturday and Sunday every morning alarm moves
later by the gap between `weekendWakeTime` and `wakeTime` (`alarmTimesOn`; 8:45 to 9:00 AM
by default). The screen says plainly that a locked or closed web app may stay quiet and
that one iPhone Clock alarm is the guarantee. Everything plays as media (`audioSession` playback), at the
media volume, so Silent and Focus do not stop it; the lock-screen pause button and any
pause restart it. The ring (`src/lib/alarm-sound.ts`, rebuilt 3 Dec 2026 after the first
was too soft) is an upbeat square-wave C-major riff with off-beat pulses, bass, kick and
clap, driven and limited: average level ≥ 0.4 of full scale from the first second
(checked in `verify-day`). It rings until he solves `alarmPuzzles` sums; "I've woken up"
appends to `state.wake[date]` and speaks `wakeLine` (the real day, our own closing lines,
no quotes) in the voice he picked (`alarmVoiceName`) or the best woman's voice the phone
has, never Rishi or a novelty voice; unconfirmed for two minutes it rings again. A solved
alarm keeps every other alarm from its time to an hour after he got up quiet; an unsolved
one rings for an hour. The block 1 bell (`useStudyBell`): if the app is open and was
tapped once, a chime and `bellLine` at the start of block 1. The block 1 push carries one
motivating line; its sound is the phone's own.

**Focus mode** (`#/focus`, `src/engine/focus.ts`): today's tasks one at a time in
timetable order, a timer stored as timestamps in `state.focus` (survives a locked
phone or a reload), and a finish that logs the task like its own screen would plus a
deep-work session. The centre button of the mobile bottom bar opens it.

**Not done, said out loud** (`src/engine/missed.ts`): the cross beside any task (My Day,
the sheets, Focus's Not done) writes `days[date].missed`. The task stays on the day's
plan, so it counts against the score, and comes back first tomorrow. Once a day is over,
every planned item left unticked is a miss too. A tick always wins over a cross.

**The reality check** (`src/engine/accountability.ts`, lines in `src/data/tough-lines.ts`):
the tone comes from the last three finished days (strong at 75% or more, steady at 50%,
slipping at 20%, off below), lowered when block 1 ends with nothing ticked and raised
when today's plan is done; with no finished day yet, a lowered tone uses
`NO_HISTORY_LINES` (about today only, never a yesterday that is not on record). It shows on top of My Day, as the morning mail's closing line
and in the idle and day-close notifications. Hard-hitting because he asked for it, but
never humiliating: consequences and the people moving ahead, no insults, no attributions.
Strong and weak lines end with his own numbers (`stakes`: days to the two-year mark and
Apna modules left, from state, never estimated).

**Phone notifications** (`src/engine/nudges.ts` decides; `src/lib/push.ts`, `public/sw.js`,
`netlify/functions/push.mjs` and the scheduled `send-push.mjs` deliver): web push to the
Home Screen app (iOS 16.4+). Each study block as it starts, an idle nudge 15 minutes after
the first block if nothing is open, the run, and the day close. `send-push` ticks every
15 minutes 02:00–20:45 UTC (07:30–02:15 IST); each event goes out once (push log in
Blobs, claimed before sending, never late). The service worker handles push and clicks
only: no fetch handler, no cache. VAPID keys come from the environment or are generated once into Blobs.

**The switch** (`src/engine/switch-plan.ts`; Roadmap, Switch tab; a card on My Day; one
line in the morning mail) is planned around two years in his current role
(`settings.twoYearMark`, default 15 Jan 2027) and `TARGET_DATE`: build the skills, package
them (from `settings.storiesFrom`, default Sun 3 Jan), apply (from the mark, `APPLY_DAYS`),
interview and close. Steps tick once into `state.switchSteps`. The forecast card
(`switchForecast`) shows Course 1, Java DSA, the sheet's core problems and the P0 system
design topics against the mark; never change his settings silently. Keep the employer's
name out of new code and copy: say "your current role".

**The sheets** (`#/sheets`; `src/engine/extras.ts` plans each day's share):
- **DSA sheet** (`src/engine/dsa-sheet.ts`): the paused tracker's 227 LeetCode problems,
  P0 and P1 first in curriculum order, then P2, then P3, with due cold re-solves first
  each day. It fills the `sheet` blocks, plus the Java DSA blocks once Alpha is done.
  Ticks go through `logAmazonItem` (outcome and spaced re-solve), never a second store.
  No sheet items while prep is the active programme.
- **System design** (`src/data/system-design.ts`): the design blocks (two hours on
  Saturday, and 45 minutes after block 1 on a weekday once Apna is done) take topics in
  study order, every P0 before the first P1; ticks are `state.foundation['sd-*']`. The
  forecast (`designForecast`) plays the weekday session forward from the day after
  Course 1's forecast close.
- **Stories**: from `storiesFrom` the Sunday 21:00 block holds two STAR stories instead
  of the lecture; ticks are `state.amazon.items`.
All three show on My Day and in Focus, and count in the day score.

**What to watch** (`src/data/watch.ts`): one main pick and one backup per subject, in
Hindi, Hinglish or English, each checked to exist before it was added. Link channel pages,
official course pages or YouTube searches, never a single video you have not opened.

**Naming.** In the UI and the mails it is "Surprise Prep" / "study for surprises", never
"Amazon". The only exceptions are factual source labels on real data (official Amazon
guidance, LeetCode's Amazon company tag, candidate reports), which must stay accurate.

## Stack — do not add to this without a reason
Vite · React 18 · TypeScript (strict) · Tailwind v4 (CSS-first tokens) ·
Radix primitives · Framer Motion · lucide-react.
Backend is Netlify Functions only (`web-push` there, for notifications). Storage is
Netlify Blobs + localStorage mirror.
No database server. No SSR. No Next.js. Push to `main` = live.

## Hard rules

1. **Framer Motion for every interactive tap.** Springs, not linear easings.
   Default `{ type: 'spring', stiffness: 400, damping: 30 }`. Honour
   `prefers-reduced-motion` via `useReducedMotion`.
2. **No emojis in the UI.** Lucide icons only. Emojis are allowed in email
   templates but never in a React component.
3. **Storage only via `src/lib/storage.ts`** through the hooks in
   `src/hooks/useAppState.ts`. Never call `localStorage` or `fetch` to the sync
   endpoint from a component. Reads are guarded by `src/lib/parse.ts`; a corrupt
   blob must degrade to defaults, never throw into the render tree. The app renders
   from the local copy at once; edits made before the first pull settles are
   replayed onto a newer server copy, never pushed over it. Other tabs adopt a
   write through the `storage` event, and a visible app pulls every 90 s and on
   return. Screens change without an exit animation; rarely used screens are lazy.
4. **No file over 300 lines.** Split by responsibility. Large data lives in JSON
   under `src/data/amazon/` (imported verbatim from the tracker; do not edit by hand).
5. **No secrets in source.** `process.env` in functions only. Never import a
   secret into anything under `src/`.
6. **Dates are IST.** Use `src/engine/dates.ts`. `todayISO()` is IST-explicit so
   it is correct in a Netlify function too. Never `new Date(str)` on a bare
   `YYYY-MM-DD`; always `parseDay`.
7. **Priority language is P0/P1/P2/P3** everywhere. The Amazon planner sheds
   P3 first, then P2 (`src/engine/amazon-plan.ts`); every item shows its reason.
8. **All day scoring goes through `src/engine/scoring.ts`.** Score planned work
   that got done (`plannedHits`), never `completed.length / planned.length`.
9. **Client and server share one engine.** `scripts/gen-engine.mjs` bundles
   `src/engine/server-entry.ts` into `netlify/functions/_shared/engine.mjs`
   (generated, committed, regenerated on every build). Functions import from it;
   never re-implement engine logic in `.mjs`.
10. **Exactly two routine emails a day**: morning (default 07:30 IST, waiting when
    he wakes at 07:45) and evening (default 17:15 IST, on his way home). Both are short, and
    every subject opens with one emoji and is built from the day's real content.
    Both run inside a 15-minute cron window and are guarded
    by the send log in Netlify Blobs (`_shared/maillog.mjs`), so a retry can never
    produce a duplicate and a missed window never bursts later. Any other send is
    an explicit button press by Ruturaj and is logged as a test.
11. **Deploys cost credits.** Verify locally and push once per session.
12. **The repository is public. No personal health data in source.** Weight,
    sleep, lab values and daily activity numbers (steps, km, calories) live only in
    the private synced store.
13. **Never fabricate.** No invented interview reports, question frequencies,
    timelines, quotes or metrics. Label every claim: official Amazon guidance /
    candidate-reported / general advice / our own inference. When a metric is
    missing render the literal string `Metric needed`.

## Content rules

- Copy is real UX writing: specific, direct, occasionally strict, never
  humiliating. It must read as written by a thoughtful person, not a template.
- The general roadmap runs two tracks a day (`src/engine/streams.ts`), each
  opened by spaced revision of recent modules: the **AI track first** — Course 1
  Apna College Prime AI/ML (his goal: done in 30 days, `COURSE1_GOAL_DAYS`),
  Course 2 Five Minute Engineering, Course 3 · AI Engineering (tier 4,
  `src/data/foundation/engineering.ts`: the steps of the AI-engineer roadmap he
  shared on 1 Dec 2026 that the first two courses do not teach — shipping with
  FastAPI and Docker, LangGraph agents and guardrails, prompting Claude, MLOps and
  monitoring with a deployed capstone, Hugging Face and LoRA, Karpathy's Zero to
  Hero — each lesson with a link and a proof), then practice (PPA, LSP) — and the **DSA
  track**, Apna College Alpha (Java), built from the curriculum PDF he supplied
  (`src/data/foundation/alpha.ts`). A track's budget is the real minutes of the
  blocks it owns (`trackRoles`): on a weekday the AI track has block 1 and, while Apna
  is open, the 19:45 session (2 h 45; three to four on weekend days), Java DSA the
  21:00 block every night.
- **Trimmed on 5 Dec 2026 so everything lands by `TARGET_DATE`** (`mandatory: false`,
  each with the reason in its blurb or a comment): Apna's Installation and Terminal
  modules (he uses both daily at work), C and C++ (C is his working language, Java is
  his interview language), LSP, and Course 3's Hugging Face/LoRA and Karpathy parts.
  They stay listed as optional, for after the switch. From Day 1 on 5 Dec the forecast
  then closes Course 1 about 8–11 Jan, Alpha about 28–31 Jan, 5ME about 6–9 Feb and
  Course 3 about 28 Feb–4 Mar, right at the target; the DSA sheet's core problems still run to about 4 Mar (our own
  projection from the timetable, not a promise).
  The AI sprint was removed on 30 Nov 2026. A track fills its blocks with
  `takeToFill` and never spills into the other track's; what does not fit
  continues tomorrow, and the forecast counts minutes, not whole modules. Every
  lesson shows where its time goes (`src/engine/time-split.ts`: watch, practice,
  notes by proof type — our own estimate, never presented as a video's length).
  Do not invent expansions of PPA, LB, DSA or LSP.
- Fitness tracks and informs. Never claim spot fat reduction; the honest note is
  `FAT_LOSS_NOTE` in `src/data/fitness.ts`. Food guidance (`src/data/nutrition.ts`)
  is labelled general guidance; never a dose or a diagnosis.
- Dinners are vegetarian with eggs (no chicken, fish or meat). Protein figures in
  `src/data/meals.ts` are labelled rough estimates for the portion written.

## Verification before calling anything done
`npm run build` clean · `npx tsc --noEmit` clean · `npm run verify` ·
`npm run test:mail` · zero console errors · screenshots at 375px and 1440px.
