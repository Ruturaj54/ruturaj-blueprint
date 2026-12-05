// GENERATED, DO NOT EDIT.
// Built by scripts/gen-engine.mjs from src/engine/server-entry.ts (one engine
// for the app and the mail functions). Regenerated on every build; edit the
// TypeScript sources under src/ and run `npm run gen:engine`.
// src/lib/settings.ts
var SETTINGS_VERSION = 5;
var DEFAULT_SETTINGS = {
  settingsVersion: SETTINGS_VERSION,
  name: "Ruturaj",
  wakeTime: "07:45",
  exerciseStart: "08:00",
  exerciseEnd: "09:00",
  officeStart: "10:00",
  officeEnd: "17:00",
  officeStudyHours: 0,
  studyBlock1Start: "17:30",
  studyBlock1End: "19:30",
  freelanceEnabled: true,
  dinnerStart: "20:30",
  studyBlock2Start: "21:00",
  studyBlock2End: "23:00",
  walkEnd: "23:45",
  studyBlock3End: "00:00",
  studyBlock3Enabled: true,
  weekendWakeTime: "09:00",
  weekendSleepTime: "23:45",
  walkTargetKm: 5,
  stackMorning: "",
  stackAfterRun: "",
  stackNight: "",
  parallelLecture: true,
  twoYearMark: "2027-01-15",
  storiesFrom: "2027-01-03",
  timezone: "Asia/Kolkata",
  morningEmailTime: "07:30",
  eveningEmailTime: "17:15",
  emailEnabled: true,
  deepWorkMinutes: 50,
  dsaTargetPerDay: 3,
  alarmTimes: ["07:30", "07:35", "07:40", "07:45"],
  alarmPuzzles: 3,
  alarmVoice: true,
  alarmVoiceName: "",
  studyBell: true,
  theme: "light"
};
var MAX_ALARMS = 8;
var PREFERENCE_KEYS = ["emailEnabled", "dsaTargetPerDay", "deepWorkMinutes", "name", "theme", "walkTargetKm", "twoYearMark", "storiesFrom", "alarmTimes", "alarmPuzzles", "alarmVoice", "alarmVoiceName", "studyBell", "stackMorning", "stackAfterRun", "stackNight"];

// src/lib/schema.ts
var STATE_VERSION = 3;
var DATA_EPOCH = 10;
var EPOCH_DAY1 = "2026-12-05";
var PREP_WINDOW_DAYS = 28;
var DEFAULT_PROGRAM = {
  phase: "general",
  amazonWindowDays: PREP_WINDOW_DAYS,
  amazonExtendedDays: 0
};
var DEFAULT_AMAZON = {
  stage: "awaiting_invite",
  oaDate: "2026-10-19",
  items: {},
  extras: {},
  solidTopics: []
};
function defaultState() {
  return {
    version: STATE_VERSION,
    dataEpoch: DATA_EPOCH,
    // "Never written": a fresh device must lose to any real copy on the server.
    updatedAt: (/* @__PURE__ */ new Date(0)).toISOString(),
    program: { ...DEFAULT_PROGRAM },
    amazon: { ...DEFAULT_AMAZON, items: {}, extras: {}, solidTopics: [] },
    foundation: {},
    tasks: {},
    days: {},
    praiseSeen: {},
    habits: {},
    dsa: [],
    deepWork: [],
    runs: [],
    exerciseOverrides: {},
    activity: {},
    dayEdits: {},
    wake: {},
    applied: [],
    switchSteps: {},
    work: [],
    applications: [],
    health: { supplements: [], labs: [], sleep: {}, adherence: {}, focus: [], weight: {} },
    settings: { ...DEFAULT_SETTINGS },
    weeklyReviews: {}
  };
}
function isStaleEpoch(state) {
  return state.dataEpoch < DATA_EPOCH;
}

// src/lib/parse-edits.ts
var isObj = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
var ISO = /^\d{4}-\d{2}-\d{2}$/;
var HHMM = /^\d{2}:\d{2}$/;
var ID = /^[A-Za-z0-9:_-]{1,80}$/;
function strMap(raw, valueOk) {
  if (!isObj(raw)) return void 0;
  const out = Object.fromEntries(
    Object.entries(raw).filter((e) => ID.test(e[0]) && typeof e[1] === "string" && valueOk(e[1]))
  );
  return Object.keys(out).length ? out : void 0;
}
function parseDayEdits(raw) {
  const out = {};
  if (!isObj(raw)) return out;
  for (const [date, v] of Object.entries(raw)) {
    if (!ISO.test(date) || !isObj(v)) continue;
    const starts = strMap(v.starts, (t2) => HHMM.test(t2));
    const moves = strMap(v.moves, (t2) => ID.test(t2));
    const skipped = Array.isArray(v.skipped) ? v.skipped.filter((x) => typeof x === "string" && ID.test(x)) : [];
    const shift = typeof v.shift === "number" && Number.isInteger(v.shift) && v.shift > 0 && v.shift <= 180 && v.shift % 15 === 0 ? v.shift : 0;
    const b = isObj(v.busy) ? v.busy : null;
    const busy = b && typeof b.start === "string" && HHMM.test(b.start) && typeof b.end === "string" && HHMM.test(b.end) && b.start !== b.end ? { start: b.start, end: b.end, label: typeof b.label === "string" && b.label.trim() ? b.label.trim().slice(0, 60) : "Busy" } : null;
    const edit = {
      ...starts ? { starts } : {},
      ...moves ? { moves } : {},
      ...skipped.length ? { skipped } : {},
      ...shift ? { shift } : {},
      ...busy ? { busy } : {}
    };
    if (Object.keys(edit).length) out[date] = edit;
  }
  return out;
}
function wakeEntry(v) {
  if (!isObj(v) || typeof v.at !== "string" || !HHMM.test(v.at)) return null;
  const alarm = typeof v.alarm === "string" && HHMM.test(v.alarm) ? v.alarm : v.at;
  const puzzles = typeof v.puzzles === "number" && Number.isFinite(v.puzzles) ? Math.min(5, Math.max(0, Math.round(v.puzzles))) : 0;
  return { at: v.at, alarm, puzzles };
}
function parseWake(raw) {
  const out = {};
  if (!isObj(raw)) return out;
  for (const [date, v] of Object.entries(raw)) {
    if (!ISO.test(date)) continue;
    const list = (Array.isArray(v) ? v : [v]).map(wakeEntry).filter((w) => w !== null).slice(0, 12);
    if (list.length) out[date] = list;
  }
  return out;
}
function parseFocus(raw) {
  if (!isObj(raw) || typeof raw.date !== "string" || !ISO.test(raw.date)) return void 0;
  const total = typeof raw.totalSeconds === "number" && Number.isFinite(raw.totalSeconds) ? Math.round(raw.totalSeconds) : 0;
  const banked = typeof raw.bankedSeconds === "number" && Number.isFinite(raw.bankedSeconds) ? Math.max(0, Math.round(raw.bankedSeconds)) : 0;
  if (total <= 0 || total > 6 * 3600) return void 0;
  const startedAt = typeof raw.startedAt === "string" && !Number.isNaN(Date.parse(raw.startedAt)) ? raw.startedAt : void 0;
  return {
    date: raw.date,
    ...typeof raw.itemId === "string" && ID.test(raw.itemId) ? { itemId: raw.itemId } : {},
    label: typeof raw.label === "string" ? raw.label.slice(0, 200) : "Focus",
    totalSeconds: total,
    bankedSeconds: banked,
    ...startedAt ? { startedAt } : {}
  };
}

// src/lib/parse.ts
var isObj2 = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
var arr = (v) => Array.isArray(v) ? v : [];
var objs = (v) => arr(v).filter(isObj2);
var rec = (v) => isObj2(v) ? v : {};
var str = (v) => typeof v === "string" ? v : void 0;
var num = (v) => typeof v === "number" && Number.isFinite(v) ? v : void 0;
var ISO2 = /^\d{4}-\d{2}-\d{2}$/;
var HHMM2 = /^\d{2}:\d{2}$/;
var iso = (v) => typeof v === "string" && ISO2.test(v) ? v : void 0;
var strings = (v) => arr(v).filter((x) => typeof x === "string");
var numbers = (v) => Object.fromEntries(
  Object.entries(rec(v)).filter(
    (e) => typeof e[1] === "number" && Number.isFinite(e[1]) && e[1] > 0
  )
);
var STAGES = ["awaiting_invite", "interview_scheduled", "interview_done"];
var OUTCOMES = ["independent", "hint", "reviewed"];
var KINDS = ["run", "walk", "strength", "mobility", "rest"];
var TASK_STATUS = ["todo", "in_progress", "done", "skipped"];
function alarmTimes(v) {
  if (!Array.isArray(v)) return [...DEFAULT_SETTINGS.alarmTimes];
  const times = v.filter((t2) => typeof t2 === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(t2));
  return [...new Set(times)].sort().slice(0, MAX_ALARMS);
}
function parseSettings(raw) {
  const s = isObj2(raw) ? raw : {};
  const version = num(s.settingsVersion) ?? 1;
  const out = { ...DEFAULT_SETTINGS };
  const keys = version >= SETTINGS_VERSION ? Object.keys(DEFAULT_SETTINGS) : [...PREFERENCE_KEYS];
  for (const k of keys) {
    const v = s[k];
    const d = DEFAULT_SETTINGS[k];
    if (k === "alarmTimes") {
      out.alarmTimes = alarmTimes(v);
      continue;
    }
    if (typeof v !== typeof d) continue;
    if (typeof d === "string" && HHMM2.test(d) && !HHMM2.test(v)) continue;
    if (typeof d === "number" && !Number.isFinite(v)) continue;
    if (k === "theme" && v !== "light" && v !== "dark" && v !== "system") continue;
    if ((k === "twoYearMark" || k === "storiesFrom") && !ISO2.test(v)) continue;
    out[k] = v;
  }
  out.officeStudyHours = Math.min(3, Math.max(0, out.officeStudyHours));
  out.walkTargetKm = Math.min(20, Math.max(1, Math.round(out.walkTargetKm * 2) / 2));
  out.dsaTargetPerDay = Math.min(10, Math.max(1, Math.round(out.dsaTargetPerDay)));
  out.deepWorkMinutes = Math.min(180, Math.max(10, Math.round(out.deepWorkMinutes)));
  out.alarmPuzzles = Math.min(5, Math.max(1, Math.round(out.alarmPuzzles)));
  if (!out.name.trim()) out.name = DEFAULT_SETTINGS.name;
  out.settingsVersion = SETTINGS_VERSION;
  return out;
}
function parseDays(raw) {
  const out = {};
  for (const [date, v] of Object.entries(rec(raw))) {
    if (!ISO2.test(date) || !isObj2(v)) continue;
    const closedAt = str(v.closedAt);
    const notes = str(v.notes);
    const blockers = str(v.blockers);
    const tomorrow = str(v.tomorrow);
    const score = num(v.score);
    const missed = strings(v.missed);
    out[date] = {
      planned: strings(v.planned),
      completed: strings(v.completed),
      ...closedAt ? { closedAt } : {},
      ...notes ? { notes } : {},
      ...blockers ? { blockers } : {},
      ...tomorrow ? { tomorrow } : {},
      ...score !== void 0 ? { score } : {},
      ...missed.length ? { missed } : {}
    };
  }
  return out;
}
function parseTasks(raw) {
  const out = {};
  for (const [id, v] of Object.entries(rec(raw))) {
    if (!isObj2(v)) continue;
    const status = TASK_STATUS.find((s) => s === v.status);
    if (!status) continue;
    out[id] = { ...v, status };
  }
  return out;
}
function parseAmazonItems(raw) {
  const out = {};
  for (const [key, v] of Object.entries(rec(raw))) {
    if (!isObj2(v)) continue;
    const doneOn = iso(v.doneOn);
    if (!doneOn) continue;
    const outcome = OUTCOMES.find((o) => o === v.outcome);
    const note = str(v.note);
    const revisitOn = iso(v.revisitOn);
    const minutes = num(v.minutes);
    const history = objs(v.history).filter((h) => iso(h.on)).map((h) => {
      const o = OUTCOMES.find((x) => x === h.outcome);
      const r = iso(h.revisitOn);
      return { on: h.on, ...o ? { outcome: o } : {}, ...r ? { revisitOn: r } : {} };
    });
    out[key] = {
      doneOn,
      ...outcome ? { outcome } : {},
      ...minutes !== void 0 ? { minutes } : {},
      ...note ? { note } : {},
      ...revisitOn ? { revisitOn } : {},
      revisits: num(v.revisits) ?? 0,
      ...history.length ? { history } : {}
    };
  }
  return out;
}
var ACTIVITY_LIMITS = {
  runKm: { max: 100, integer: false },
  walkKm: { max: 100, integer: false },
  steps: { max: 2e5, integer: true },
  distanceKm: { max: 150, integer: false },
  activeKcal: { max: 1e4, integer: true },
  totalKcal: { max: 15e3, integer: true }
};
function cleanActivityValue(key, v) {
  const n = num(v);
  const limit = ACTIVITY_LIMITS[key];
  if (n === void 0 || n <= 0 || n > limit.max) return void 0;
  return limit.integer ? Math.round(n) : Math.round(n * 100) / 100;
}
function parseActivity(raw) {
  const out = {};
  for (const [date, v] of Object.entries(rec(raw))) {
    if (!ISO2.test(date) || !isObj2(v)) continue;
    const log = {};
    for (const key of Object.keys(ACTIVITY_LIMITS)) {
      const clean = cleanActivityValue(key, v[key]);
      if (clean !== void 0) log[key] = clean;
    }
    if (Object.keys(log).length) out[date] = log;
  }
  return out;
}
function parseWorkouts(raw) {
  return objs(raw).filter((w) => typeof w.id === "string" && iso(w.date)).map((w) => ({
    id: w.id,
    date: w.date,
    slot: w.slot === "evening" ? "evening" : "morning",
    // Pre-redesign entries were runs only and carried no kind.
    kind: KINDS.find((k) => k === w.kind) ?? "run",
    minutes: num(w.minutes) ?? 0,
    ...typeof w.km === "number" && w.km > 0 ? { km: w.km } : {},
    ...Array.isArray(w.parts) ? { parts: strings(w.parts) } : {}
  }));
}
function parseState(raw) {
  const base = defaultState();
  if (!isObj2(raw)) return base;
  const health = isObj2(raw.health) ? raw.health : {};
  const program = isObj2(raw.program) ? raw.program : {};
  const amazon = isObj2(raw.amazon) ? raw.amazon : {};
  const startedOn = iso(program.startedOn);
  const amazonCompletedOn = iso(program.amazonCompletedOn);
  const generalStartedOn = iso(program.generalStartedOn);
  const interviewDate = iso(amazon.interviewDate);
  const interviewNote = str(amazon.interviewNote);
  const windowDays = num(program.amazonWindowDays);
  const amazonPausedOn = iso(program.amazonPausedOn);
  const kickoffRaw = isObj2(program.kickoff) ? program.kickoff : {};
  const kickoff = iso(kickoffRaw.date) && typeof kickoffRaw.from === "string" && HHMM2.test(kickoffRaw.from) ? { date: kickoffRaw.date, from: kickoffRaw.from } : void 0;
  return {
    version: num(raw.version) ?? STATE_VERSION,
    dataEpoch: num(raw.dataEpoch) ?? 0,
    updatedAt: str(raw.updatedAt) ?? base.updatedAt,
    program: {
      ...DEFAULT_PROGRAM,
      ...startedOn ? { startedOn } : {},
      phase: program.phase === "amazon" ? "amazon" : "general",
      amazonWindowDays: windowDays !== void 0 && windowDays >= 1 ? Math.round(windowDays) : DEFAULT_PROGRAM.amazonWindowDays,
      amazonExtendedDays: Math.max(0, num(program.amazonExtendedDays) ?? 0),
      ...amazonCompletedOn ? { amazonCompletedOn } : {},
      ...generalStartedOn ? { generalStartedOn } : {},
      ...amazonPausedOn ? { amazonPausedOn } : {},
      ...kickoff ? { kickoff } : {}
    },
    amazon: {
      stage: STAGES.find((s) => s === amazon.stage) ?? DEFAULT_AMAZON.stage,
      oaDate: iso(amazon.oaDate) ?? DEFAULT_AMAZON.oaDate,
      ...interviewDate ? { interviewDate } : {},
      ...interviewNote ? { interviewNote } : {},
      items: parseAmazonItems(amazon.items),
      extras: Object.fromEntries(
        Object.entries(rec(amazon.extras)).filter((e) => Boolean(iso(e[1])))
      ),
      solidTopics: strings(amazon.solidTopics)
    },
    foundation: Object.fromEntries(Object.entries(rec(raw.foundation)).filter((e) => e[1] === true)),
    foundationUnlockedAt: str(raw.foundationUnlockedAt),
    foundationOverride: raw.foundationOverride === true,
    tasks: parseTasks(raw.tasks),
    days: parseDays(raw.days),
    praiseSeen: Object.fromEntries(Object.entries(rec(raw.praiseSeen)).filter((e) => e[1] === true)),
    habits: Object.fromEntries(Object.entries(rec(raw.habits)).map(([d, ids]) => [d, strings(ids)])),
    dsa: objs(raw.dsa).filter((a) => typeof a.problem === "string" && iso(a.date)),
    deepWork: objs(raw.deepWork).filter((d) => iso(d.date) && typeof d.actualMinutes === "number"),
    runs: parseWorkouts(raw.runs),
    // A rest day, or a one-day evening run (weekdays only; the schedule ignores it at the weekend).
    exerciseOverrides: Object.fromEntries(
      Object.entries(rec(raw.exerciseOverrides)).filter(
        (e) => ISO2.test(e[0]) && (e[1] === "rest" || e[1] === "evening")
      )
    ),
    activity: parseActivity(raw.activity),
    dayEdits: parseDayEdits(raw.dayEdits),
    wake: parseWake(raw.wake),
    applied: strings(raw.applied).slice(0, 200),
    ...parseFocus(raw.focus) ? { focus: parseFocus(raw.focus) } : {},
    switchSteps: Object.fromEntries(
      Object.entries(rec(raw.switchSteps)).filter((e) => Boolean(iso(e[1])))
    ),
    work: objs(raw.work).filter((w) => typeof w.raw === "string"),
    applications: objs(raw.applications).filter((a) => typeof a.company === "string"),
    health: {
      supplements: objs(health.supplements),
      labs: objs(health.labs).filter((l) => typeof l.marker === "string"),
      nextTestDate: iso(health.nextTestDate),
      sleep: numbers(health.sleep),
      adherence: Object.fromEntries(Object.entries(rec(health.adherence)).map(([d, ids]) => [d, strings(ids)])),
      focus: strings(health.focus),
      weight: numbers(health.weight)
    },
    settings: parseSettings(raw.settings),
    weeklyReviews: Object.fromEntries(Object.entries(rec(raw.weeklyReviews)).filter((e) => isObj2(e[1])))
  };
}

// src/engine/dates.ts
var IST_OFFSET_MINUTES = 330;
var MS_PER_DAY = 864e5;
var DAY_START_HOUR = 4;
var TARGET_DATE = "2027-02-28";
var pad = (n) => String(n).padStart(2, "0");
function parseDay(iso2) {
  return /* @__PURE__ */ new Date(`${iso2}T12:00:00`);
}
function formatISO(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function todayISO(now = /* @__PURE__ */ new Date()) {
  const shifted = new Date(now.getTime() + IST_OFFSET_MINUTES * 6e4 - DAY_START_HOUR * 36e5);
  return `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}`;
}
function istDateISO(now = /* @__PURE__ */ new Date()) {
  const shifted = new Date(now.getTime() + IST_OFFSET_MINUTES * 6e4);
  return `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}`;
}
function istClock(now = /* @__PURE__ */ new Date()) {
  const shifted = new Date(now.getTime() + IST_OFFSET_MINUTES * 6e4);
  return `${pad(shifted.getUTCHours())}:${pad(shifted.getUTCMinutes())}`;
}
function istMinutes(now = /* @__PURE__ */ new Date()) {
  const [h, m] = istClock(now).split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}
function addDays(iso2, delta) {
  const d = parseDay(iso2);
  d.setDate(d.getDate() + delta);
  return formatISO(d);
}
function daysBetween(from, to) {
  return Math.round((parseDay(to).getTime() - parseDay(from).getTime()) / MS_PER_DAY);
}
var generalStart = null;
function configureMission(start) {
  generalStart = start ?? null;
}
function missionStart() {
  return generalStart ?? todayISO();
}
function missionTotalDays() {
  return Math.max(60, daysBetween(missionStart(), TARGET_DATE) + 1);
}
function dateForDay(n) {
  return addDays(missionStart(), n - 1);
}
function dayForDate(iso2) {
  return daysBetween(missionStart(), iso2) + 1;
}
function clampDay(n) {
  const total = missionTotalDays();
  if (n < 1) return 1;
  if (n > total) return total;
  return n;
}
function currentDay() {
  return clampDay(dayForDate(todayISO()));
}
function weekdayOf(iso2) {
  return parseDay(iso2).getDay();
}
function isSunday(iso2) {
  return weekdayOf(iso2) === 0;
}
function isWeekend(iso2) {
  const d = weekdayOf(iso2);
  return d === 0 || d === 6;
}
function weekOfDay(n) {
  return Math.ceil(n / 7);
}
function formatLong(iso2) {
  return parseDay(iso2).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
}
function formatShort(iso2) {
  return parseDay(iso2).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}
function formatWeekday(iso2) {
  return parseDay(iso2).toLocaleDateString("en-IN", { weekday: "long" });
}

// src/lib/restart.ts
function keepRecords(fresh, from) {
  fresh.health.supplements = from.health.supplements;
  fresh.health.labs = from.health.labs;
  fresh.health.nextTestDate = from.health.nextTestDate;
  fresh.health.focus = from.health.focus;
  fresh.health.weight = from.health.weight;
  fresh.health.sleep = from.health.sleep;
  fresh.runs = from.runs;
  fresh.activity = from.activity;
  fresh.work = from.work;
  fresh.applications = from.applications;
  fresh.switchSteps = from.switchSteps;
  fresh.wake = from.wake;
  fresh.applied = from.applied;
}
var hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
var minutesOf = (t2, fallback) => {
  const [h, m] = t2.split(":").map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : fallback;
};
function weekdayRestart(date) {
  const dow = weekdayOf(date);
  return dow >= 1 && dow <= 5;
}
function kickoffFor(now, today, settings) {
  if (todayISO(now) !== today || weekdayRestart(today)) return void 0;
  const dinner = minutesOf(settings.dinnerStart, 20 * 60 + 30);
  const lightsOut = minutesOf(settings.studyBlock3End, 0) || 24 * 60;
  const from = Math.floor(istMinutes(now) / 15) * 15;
  if (from < 12 * 60) return void 0;
  const afternoon = from <= dinner - 45;
  const evening = from >= dinner && from <= lightsOut - 75;
  if (!afternoon && !evening) return void 0;
  return { date: today, from: hhmm(evening ? Math.min(from, lightsOut - 105) : from) };
}
function freshForNewEpoch(from, today = todayISO(), now = /* @__PURE__ */ new Date(), day1 = EPOCH_DAY1) {
  const fresh = defaultState();
  const blank = !from.program.startedOn && Object.keys(from.foundation).length === 0 && Object.keys(from.days).length === 0;
  if (from.updatedAt === (/* @__PURE__ */ new Date(0)).toISOString() && blank) return fresh;
  fresh.settings = { ...from.settings };
  fresh.settings.wakeTime = DEFAULT_SETTINGS.wakeTime;
  fresh.settings.exerciseStart = DEFAULT_SETTINGS.exerciseStart;
  fresh.settings.exerciseEnd = DEFAULT_SETTINGS.exerciseEnd;
  fresh.amazon = structuredClone(from.amazon);
  if (from.dataEpoch >= 6) {
    fresh.foundation = { ...from.foundation };
    fresh.tasks = structuredClone(from.tasks);
    if (from.foundationUnlockedAt) fresh.foundationUnlockedAt = from.foundationUnlockedAt;
    if (from.foundationOverride) fresh.foundationOverride = true;
  }
  keepRecords(fresh, from);
  for (const [date, log] of Object.entries(from.days)) if (date >= day1 && date <= today) fresh.days[date] = structuredClone(log);
  const { amazonCompletedOn: _done, kickoff: _kick, ...program } = from.program;
  fresh.program = {
    ...program,
    amazonWindowDays: from.program.amazonWindowDays || PREP_WINDOW_DAYS,
    amazonExtendedDays: 0,
    startedOn: day1,
    phase: "general",
    generalStartedOn: day1,
    amazonPausedOn: day1
  };
  const kickoff = day1 === today ? kickoffFor(now, today, fresh.settings) : void 0;
  if (kickoff) fresh.program.kickoff = kickoff;
  return fresh;
}
function freshKeepingSettings(from) {
  const fresh = defaultState();
  fresh.settings = { ...DEFAULT_SETTINGS, ...from.settings };
  fresh.amazon = { ...DEFAULT_AMAZON, items: {}, extras: {}, solidTopics: [] };
  fresh.program = { ...DEFAULT_PROGRAM };
  keepRecords(fresh, from);
  return fresh;
}

// src/engine/program.ts
function programInfo(state, today = todayISO()) {
  const p = state.program;
  const started = Boolean(p.startedOn);
  const startedOn = p.startedOn ?? today;
  const upcoming = started && today < startedOn;
  const day = started ? Math.max(1, daysBetween(startedOn, today) + 1) : 0;
  const windowDays = p.amazonWindowDays + p.amazonExtendedDays;
  const endsOn = addDays(startedOn, windowDays - 1);
  const overrun = started && p.phase === "amazon" && today > endsOn;
  const generalStarted = p.phase === "general" && Boolean(p.generalStartedOn);
  const totalDays = missionTotalDays();
  const generalDay = generalStarted ? clampDay(dayForDate(today)) : 0;
  return {
    started,
    upcoming,
    startedOn,
    day,
    phase: p.phase,
    amazonPaused: p.phase === "general" && Boolean(p.amazonPausedOn),
    amazon: {
      day: Math.max(1, daysBetween(startedOn, today) + 1),
      windowDays,
      endsOn,
      // Inclusive of today: on the last day of the window this reads 1.
      daysLeft: overrun ? 0 : Math.max(0, daysBetween(today, endsOn) + 1),
      overrun
    },
    general: {
      started: generalStarted,
      startedOn: p.generalStartedOn ?? null,
      day: generalDay,
      totalDays,
      daysLeft: generalStarted ? Math.max(0, totalDays - generalDay) : totalDays
    },
    daysToTarget: Math.max(0, daysBetween(today, TARGET_DATE))
  };
}
function startProgram(draft, today = todayISO()) {
  if (draft.program.startedOn) return;
  draft.program.startedOn = today;
  draft.program.phase = "general";
  draft.program.generalStartedOn = today;
  draft.program.amazonPausedOn = today;
}

// src/data/amazon/plan.json
var plan_default = {
  start: [
    2026,
    9,
    22
  ],
  phases: [
    {
      n: 1,
      name: "Basics",
      range: "Days 1\u20137 \xB7 22\u201328 Oct",
      desc: "Learn each pattern\u2019s template on easy problems, so the harder versions later feel familiar."
    },
    {
      n: 2,
      name: "Core patterns",
      range: "Days 8\u201319 \xB7 29 Oct \u2013 9 Nov",
      desc: "The must-do medium problems for every pattern Amazon tests, with a 40-minute timer each."
    },
    {
      n: 3,
      name: "Asked questions and mocks",
      range: "Days 20\u201328 \xB7 10\u201318 Nov",
      desc: "The problems, or their closest matches, from real SDE-1 rounds, plus hard practice and full mocks. <b>If your interview call comes early, jump straight here</b> and fit the rest into the days before the interview."
    }
  ],
  days: [
    {
      n: 1,
      phase: 1,
      title: "Complexity, arrays and hashing",
      hours: "Evening + night \xB7 ~7 h",
      weekend: false,
      coach: "You cleared the OA with every test case passing. Bring that same focus for 28 more days.",
      items: [
        {
          t: "task",
          k: "Learn",
          text: "Big-O basics: loops, nested loops, recursion, and how to work out space complexity",
          key: "d1-bigo"
        },
        {
          t: "lc",
          slug: "two-sum",
          name: "Two Sum",
          d: "E",
          a: 1,
          src: [
            "rd1",
            "freq"
          ],
          key: "two-sum",
          n: 1,
          f3: 100,
          f30: 100
        },
        {
          t: "lc",
          slug: "contains-duplicate",
          name: "Contains Duplicate",
          d: "E",
          key: "contains-duplicate",
          n: 217,
          f3: 48.1
        },
        {
          t: "lc",
          slug: "valid-anagram",
          name: "Valid Anagram",
          d: "E",
          key: "valid-anagram",
          n: 242,
          f3: 59.5,
          f30: 61.7
        },
        {
          t: "lc",
          slug: "best-time-to-buy-and-sell-stock",
          name: "Best Time to Buy and Sell Stock",
          d: "E",
          key: "best-time-to-buy-and-sell-stock",
          n: 121,
          f3: 71.5,
          f30: 79.3
        },
        {
          t: "lc",
          slug: "majority-element",
          name: "Majority Element",
          d: "E",
          key: "majority-element",
          n: 169,
          f3: 59.5
        },
        {
          t: "task",
          k: "LP",
          text: "Write your <b>hard deadline</b> story, including how you handled changing requirements",
          src: [
            "lc7724048",
            "lc8542365"
          ],
          key: "d1-lp"
        },
        {
          t: "task",
          k: "Notes",
          text: "Start the mistakes notebook: pattern, key idea, the bug",
          key: "d1-notebook"
        }
      ],
      night: [
        {
          t: "lc",
          slug: "longest-common-prefix",
          name: "Longest Common Prefix",
          d: "E",
          key: "longest-common-prefix",
          n: 14,
          f3: 69.3,
          f30: 61.7
        },
        {
          t: "lc",
          slug: "valid-sudoku",
          name: "Valid Sudoku",
          d: "M",
          key: "valid-sudoku",
          n: 36,
          f3: 61.2,
          f30: 75.9
        },
        {
          t: "lc",
          slug: "first-unique-character-in-a-string",
          name: "First Unique Character in a String",
          d: "E",
          key: "first-unique-character-in-a-string",
          n: 387,
          f3: 36.4
        }
      ]
    },
    {
      n: 2,
      phase: 1,
      title: "Two pointers and prefix sums",
      hours: "Evening + night \xB7 ~7 h",
      weekend: false,
      coach: "Two pointers, one goal. Showing up again tomorrow is the whole trick.",
      items: [
        {
          t: "task",
          k: "Learn",
          text: "Watch the two pointers and prefix sums concept video (videsiqna.in or NeetCode), then solve without hints",
          key: "d2-learn"
        },
        {
          t: "lc",
          slug: "valid-palindrome",
          name: "Valid Palindrome",
          d: "E",
          key: "valid-palindrome",
          n: 125,
          f3: 48.1
        },
        {
          t: "lc",
          slug: "merge-sorted-array",
          name: "Merge Sorted Array",
          d: "E",
          key: "merge-sorted-array",
          n: 88,
          f3: 55.7
        },
        {
          t: "lc",
          slug: "move-zeroes",
          name: "Move Zeroes",
          d: "E",
          a: 2,
          src: [
            "gfg2022",
            "freq"
          ],
          key: "move-zeroes",
          n: 283,
          f3: 71.5,
          f30: 72
        },
        {
          t: "lc",
          slug: "two-sum-ii-input-array-is-sorted",
          name: "Two Sum II",
          d: "M",
          a: 1,
          src: [
            "rd1"
          ],
          note: "Then your own version: the largest pair sum \u2264 X (the asked ladder)",
          key: "two-sum-ii-input-array-is-sorted",
          n: 167,
          f3: 44.9
        },
        {
          t: "lc",
          slug: "running-sum-of-1d-array",
          name: "Running Sum of 1d Array",
          d: "E",
          key: "running-sum-of-1d-array",
          n: 1480,
          f3: 36.4
        },
        {
          t: "lc",
          slug: "find-pivot-index",
          name: "Find Pivot Index",
          d: "E",
          key: "find-pivot-index",
          n: 724,
          f3: 41
        },
        {
          t: "task",
          k: "LP",
          text: "<b>Going beyond your responsibility</b>",
          src: [
            "lc6393977",
            "lc7035289"
          ],
          key: "d2-lp"
        }
      ],
      night: [
        {
          t: "lc",
          slug: "remove-duplicates-from-sorted-array",
          name: "Remove Duplicates from Sorted Array",
          d: "E",
          key: "remove-duplicates-from-sorted-array",
          n: 26,
          f3: 57.7,
          f30: 44.3
        },
        {
          t: "lc",
          slug: "sort-colors",
          name: "Sort Colors",
          d: "M",
          key: "sort-colors",
          n: 75,
          f3: 36.4
        }
      ]
    },
    {
      n: 3,
      phase: 1,
      title: "Binary search and sliding window",
      hours: "Full day \xB7 ~11 h",
      weekend: true,
      coach: "Binary search your doubts: cut them in half every day until only the answer is left.",
      items: [
        {
          t: "task",
          k: "Learn",
          text: "Watch the binary search and sliding window concept video (videsiqna.in or NeetCode), then solve without hints",
          key: "d3-learn"
        },
        {
          t: "lc",
          slug: "binary-search",
          name: "Binary Search",
          d: "E",
          key: "binary-search",
          n: 704,
          f3: 50.9,
          f30: 67.4
        },
        {
          t: "lc",
          slug: "search-insert-position",
          name: "Search Insert Position",
          d: "E",
          key: "search-insert-position",
          n: 35,
          f3: 48.1
        },
        {
          t: "lc",
          slug: "first-bad-version",
          name: "First Bad Version",
          d: "E",
          key: "first-bad-version",
          n: 278
        },
        {
          t: "lc",
          slug: "sqrtx",
          name: "Sqrt(x)",
          d: "E",
          key: "sqrtx",
          n: 69,
          f3: 59.5,
          f30: 54.4
        },
        {
          t: "lc",
          slug: "maximum-average-subarray-i",
          name: "Maximum Average Subarray I",
          d: "E",
          key: "maximum-average-subarray-i",
          n: 643,
          f3: 50.9
        },
        {
          t: "lc",
          slug: "longest-substring-without-repeating-characters",
          name: "Longest Substring Without Repeating Characters",
          d: "M",
          a: 1,
          src: [
            "lc6393977",
            "freq"
          ],
          key: "longest-substring-without-repeating-characters",
          n: 3,
          f3: 79.8,
          f30: 89.7
        },
        {
          t: "task",
          k: "LP",
          text: "A <b>missed deadline</b>: how you told stakeholders and what you would do differently",
          src: [
            "lc6393977",
            "lc6738470"
          ],
          key: "d3-lp"
        }
      ],
      night: [
        {
          t: "lc",
          slug: "find-first-and-last-position-of-element-in-sorted-array",
          name: "Find First and Last Position of Element in Sorted Array",
          d: "M",
          key: "find-first-and-last-position-of-element-in-sorted-array",
          n: 34,
          f3: 50.9,
          f30: 44.3
        },
        {
          t: "lc",
          slug: "max-consecutive-ones-iii",
          name: "Max Consecutive Ones III",
          d: "M",
          key: "max-consecutive-ones-iii",
          n: 1004,
          f3: 55.7,
          f30: 67.4
        },
        {
          t: "lc",
          slug: "search-a-2d-matrix-ii",
          name: "Search a 2D Matrix II",
          d: "M",
          key: "search-a-2d-matrix-ii",
          n: 240,
          f3: 48.1,
          f30: 44.3
        }
      ]
    },
    {
      n: 4,
      phase: 1,
      title: "Recursion and binary trees + mock 0",
      hours: "Full day \xB7 ~11 h",
      weekend: true,
      coach: "First mock today. Talking through your approach feels awkward now and normal by Day 25.",
      items: [
        {
          t: "task",
          k: "Learn",
          text: "Watch the recursion and tree traversal concept video (videsiqna.in or NeetCode), then solve without hints",
          key: "d5-learn"
        },
        {
          t: "lc",
          slug: "binary-tree-inorder-traversal",
          name: "Binary Tree Inorder Traversal",
          d: "E",
          note: "Recursive and iterative",
          key: "binary-tree-inorder-traversal",
          n: 94
        },
        {
          t: "lc",
          slug: "binary-tree-preorder-traversal",
          name: "Binary Tree Preorder Traversal",
          d: "E",
          note: "Recursive and iterative",
          key: "binary-tree-preorder-traversal",
          n: 144,
          f3: 30.5
        },
        {
          t: "lc",
          slug: "binary-tree-postorder-traversal",
          name: "Binary Tree Postorder Traversal",
          d: "E",
          note: "Recursive and iterative",
          key: "binary-tree-postorder-traversal",
          n: 145
        },
        {
          t: "lc",
          slug: "maximum-depth-of-binary-tree",
          name: "Maximum Depth of Binary Tree",
          d: "E",
          key: "maximum-depth-of-binary-tree",
          n: 104,
          f3: 30.5
        },
        {
          t: "lc",
          slug: "invert-binary-tree",
          name: "Invert Binary Tree",
          d: "E",
          key: "invert-binary-tree",
          n: 226
        },
        {
          t: "lc",
          slug: "same-tree",
          name: "Same Tree",
          d: "E",
          key: "same-tree",
          n: 100,
          f3: 36.4
        },
        {
          t: "lc",
          slug: "symmetric-tree",
          name: "Symmetric Tree",
          d: "E",
          key: "symmetric-tree",
          n: 101,
          f3: 30.5
        },
        {
          t: "lc",
          slug: "path-sum",
          name: "Path Sum",
          d: "E",
          note: "Sets up the path-sum questions asked later",
          key: "path-sum",
          n: 112
        },
        {
          t: "lc",
          slug: "binary-tree-level-order-traversal",
          name: "Binary Tree Level Order Traversal",
          d: "M",
          key: "binary-tree-level-order-traversal",
          n: 102,
          f3: 36.4,
          f30: 44.3
        },
        {
          t: "task",
          k: "Mock",
          text: "<b>Mock 0</b> (1 hour): two easy problems, explained out loud with complexity and a dry run",
          key: "d5-mock"
        },
        {
          t: "task",
          k: "Review",
          text: "Re-solve every miss in your notebook from days 1\u20133",
          key: "d5-review"
        },
        {
          t: "task",
          k: "LP",
          text: "A time you had to <b>dive deep</b> into a problem",
          src: [
            "lc7724048",
            "lc8014509"
          ],
          key: "d5-lp"
        }
      ],
      night: [
        {
          t: "lc",
          slug: "balanced-binary-tree",
          name: "Balanced Binary Tree",
          d: "E",
          key: "balanced-binary-tree",
          n: 110,
          f3: 36.4
        },
        {
          t: "lc",
          slug: "convert-sorted-array-to-binary-search-tree",
          name: "Convert Sorted Array to Binary Search Tree",
          d: "E",
          key: "convert-sorted-array-to-binary-search-tree",
          n: 108,
          f3: 36.4,
          f30: 44.3
        },
        {
          t: "lc",
          slug: "generate-parentheses",
          name: "Generate Parentheses",
          d: "M",
          note: "Recursion warm-up for backtracking",
          key: "generate-parentheses",
          n: 22,
          f3: 65.7,
          f30: 72
        }
      ]
    },
    {
      n: 5,
      phase: 1,
      title: "Stacks, queues and linked lists",
      hours: "Evening + night \xB7 ~7 h",
      weekend: false,
      coach: "Every bug you log in the notebook is one you won\u2019t repeat in the interview.",
      items: [
        {
          t: "task",
          k: "Learn",
          text: "Watch the stack and linked list concept video (videsiqna.in or NeetCode), then solve without hints",
          key: "d4-learn"
        },
        {
          t: "lc",
          slug: "valid-parentheses",
          name: "Valid Parentheses",
          d: "E",
          key: "valid-parentheses",
          n: 20,
          f3: 65.7,
          f30: 67.4
        },
        {
          t: "lc",
          slug: "implement-queue-using-stacks",
          name: "Implement Queue using Stacks",
          d: "E",
          key: "implement-queue-using-stacks",
          n: 232
        },
        {
          t: "lc",
          slug: "reverse-linked-list",
          name: "Reverse Linked List",
          d: "E",
          key: "reverse-linked-list",
          n: 206,
          f3: 41
        },
        {
          t: "lc",
          slug: "merge-two-sorted-lists",
          name: "Merge Two Sorted Lists",
          d: "E",
          key: "merge-two-sorted-lists",
          n: 21,
          f3: 48.1,
          f30: 44.3
        },
        {
          t: "lc",
          slug: "linked-list-cycle",
          name: "Linked List Cycle",
          d: "E",
          key: "linked-list-cycle",
          n: 141,
          f3: 57.7,
          f30: 61.7
        },
        {
          t: "lc",
          slug: "middle-of-the-linked-list",
          name: "Middle of the Linked List",
          d: "E",
          key: "middle-of-the-linked-list",
          n: 876,
          f3: 41
        },
        {
          t: "task",
          k: "LP",
          text: "<b>Something challenging you built</b>",
          src: [
            "lc6393977",
            "lc7035289"
          ],
          key: "d4-lp"
        }
      ],
      night: [
        {
          t: "lc",
          slug: "asteroid-collision",
          name: "Asteroid Collision",
          d: "M",
          key: "asteroid-collision",
          n: 735,
          f3: 57.7
        },
        {
          t: "lc",
          slug: "palindrome-linked-list",
          name: "Palindrome Linked List",
          d: "E",
          key: "palindrome-linked-list",
          n: 234,
          f3: 36.4
        },
        {
          t: "lc",
          slug: "odd-even-linked-list",
          name: "Odd Even Linked List",
          d: "M",
          key: "odd-even-linked-list",
          n: 328,
          f3: 41
        }
      ]
    },
    {
      n: 6,
      phase: 1,
      title: "BST, heaps and hashing",
      hours: "Evening + night \xB7 ~7 h",
      weekend: false,
      coach: "A heap keeps the best on top. So does consistency.",
      items: [
        {
          t: "task",
          k: "Learn",
          text: "Watch the BST and heap concept video (videsiqna.in or NeetCode), then solve without hints",
          key: "d6-learn"
        },
        {
          t: "lc",
          slug: "search-in-a-binary-search-tree",
          name: "Search in a Binary Search Tree",
          d: "E",
          key: "search-in-a-binary-search-tree",
          n: 700
        },
        {
          t: "lc",
          slug: "insert-into-a-binary-search-tree",
          name: "Insert into a Binary Search Tree",
          d: "M",
          a: 1,
          src: [
            "roundz"
          ],
          key: "insert-into-a-binary-search-tree",
          n: 701
        },
        {
          t: "lc",
          slug: "kth-largest-element-in-a-stream",
          name: "Kth Largest Element in a Stream",
          d: "E",
          key: "kth-largest-element-in-a-stream",
          n: 703,
          f3: 22.6
        },
        {
          t: "lc",
          slug: "last-stone-weight",
          name: "Last Stone Weight",
          d: "E",
          key: "last-stone-weight",
          n: 1046
        },
        {
          t: "lc",
          slug: "top-k-frequent-elements",
          name: "Top K Frequent Elements",
          d: "M",
          key: "top-k-frequent-elements",
          n: 347,
          f3: 71.5,
          f30: 44.3
        },
        {
          t: "lc",
          slug: "group-anagrams",
          name: "Group Anagrams",
          d: "M",
          key: "group-anagrams",
          n: 49,
          f3: 73.4,
          f30: 72
        },
        {
          t: "lc",
          slug: "longest-consecutive-sequence",
          name: "Longest Consecutive Sequence",
          d: "M",
          key: "longest-consecutive-sequence",
          n: 128,
          f3: 61.2,
          f30: 54.4
        },
        {
          t: "task",
          k: "Problem",
          text: "Find the households that submitted duplicate interest forms across member lists. Code the O(n\xB7m) brute force first, then the O(n+m) hash-set version.",
          a: 1,
          src: [
            "lc7621408"
          ],
          key: "d6-dupforms"
        },
        {
          t: "task",
          k: "LP",
          text: "<b>Convincing someone</b> of your approach, and <b>a conflict</b>",
          src: [
            "lc7724048",
            "roundz"
          ],
          key: "d6-lp"
        }
      ],
      night: [
        {
          t: "lc",
          slug: "reorganize-string",
          name: "Reorganize String",
          d: "M",
          key: "reorganize-string",
          n: 767,
          f3: 68.2,
          f30: 54.4
        },
        {
          t: "lc",
          slug: "intersection-of-two-arrays",
          name: "Intersection of Two Arrays",
          d: "E",
          note: "Warm-up for the duplicate-forms question",
          key: "intersection-of-two-arrays",
          n: 349,
          f3: 36.4
        }
      ]
    },
    {
      n: 7,
      phase: 1,
      title: "Graphs, greedy and DP basics",
      hours: "Evening + night \xB7 ~7 h",
      weekend: false,
      coach: "One week done. Most people stop around now. You are building the habit that gets offers.",
      items: [
        {
          t: "task",
          k: "Learn",
          text: "Watch the BFS/DFS, greedy and DP concept video (videsiqna.in or NeetCode), then solve without hints",
          key: "d7-learn"
        },
        {
          t: "lc",
          slug: "flood-fill",
          name: "Flood Fill",
          d: "E",
          key: "flood-fill",
          n: 733,
          f3: 36.4
        },
        {
          t: "lc",
          slug: "number-of-islands",
          name: "Number of Islands",
          d: "M",
          a: 1,
          src: [
            "lc8014509",
            "lc8029194",
            "freq"
          ],
          key: "number-of-islands",
          n: 200,
          f3: 69.3,
          f30: 79.3
        },
        {
          t: "lc",
          slug: "find-if-path-exists-in-graph",
          name: "Find if Path Exists in Graph",
          d: "E",
          key: "find-if-path-exists-in-graph",
          n: 1971,
          f3: 22.6,
          f30: 44.3
        },
        {
          t: "lc",
          slug: "assign-cookies",
          name: "Assign Cookies",
          d: "E",
          key: "assign-cookies",
          n: 455
        },
        {
          t: "lc",
          slug: "lemonade-change",
          name: "Lemonade Change",
          d: "E",
          key: "lemonade-change",
          n: 860
        },
        {
          t: "lc",
          slug: "climbing-stairs",
          name: "Climbing Stairs",
          d: "E",
          a: 2,
          src: [
            "gfg2022"
          ],
          key: "climbing-stairs",
          n: 70,
          f3: 55.7
        },
        {
          t: "lc",
          slug: "min-cost-climbing-stairs",
          name: "Min Cost Climbing Stairs",
          d: "E",
          key: "min-cost-climbing-stairs",
          n: 746
        },
        {
          t: "lc",
          slug: "house-robber",
          name: "House Robber",
          d: "M",
          a: 1,
          src: [
            "lc8542365",
            "lc8029194",
            "lc7621408"
          ],
          key: "house-robber",
          n: 198,
          f3: 53.4,
          f30: 67.4
        },
        {
          t: "task",
          k: "LP",
          text: "<b>Critical feedback</b> you received and what you changed",
          src: [
            "lc6393977",
            "lc6738470",
            "lc8542365"
          ],
          key: "d7-lp"
        }
      ],
      night: [
        {
          t: "lc",
          slug: "pascals-triangle",
          name: "Pascal's Triangle",
          d: "E",
          key: "pascals-triangle",
          n: 118,
          f3: 48.1
        },
        {
          t: "lc",
          slug: "best-time-to-buy-and-sell-stock-ii",
          name: "Best Time to Buy and Sell Stock II",
          d: "M",
          key: "best-time-to-buy-and-sell-stock-ii",
          n: 122,
          f3: 41,
          f30: 54.4
        }
      ]
    },
    {
      n: 8,
      phase: 2,
      title: "Arrays and prefix sums",
      hours: "Evening + night \xB7 ~7 h",
      weekend: false,
      coach: "Prefix sums: small totals add up. So do your nights.",
      items: [
        {
          t: "lc",
          slug: "3sum",
          name: "3Sum",
          d: "M",
          key: "3sum",
          n: 15,
          f3: 69.3,
          f30: 54.4
        },
        {
          t: "lc",
          slug: "container-with-most-water",
          name: "Container With Most Water",
          d: "M",
          key: "container-with-most-water",
          n: 11,
          f3: 71.5,
          f30: 67.4
        },
        {
          t: "lc",
          slug: "product-of-array-except-self",
          name: "Product of Array Except Self",
          d: "M",
          key: "product-of-array-except-self",
          n: 238,
          f3: 62.8,
          f30: 61.7
        },
        {
          t: "lc",
          slug: "subarray-sum-equals-k",
          name: "Subarray Sum Equals K",
          d: "M",
          key: "subarray-sum-equals-k",
          n: 560,
          f3: 69.3,
          f30: 72
        },
        {
          t: "lc",
          slug: "maximum-subarray",
          name: "Maximum Subarray",
          d: "M",
          note: "Kadane: the base for the circular and |a[i] \u2212 a[j]| = k versions asked in 2026",
          key: "maximum-subarray",
          n: 53,
          f3: 69.3,
          f30: 54.4
        },
        {
          t: "lc",
          slug: "continuous-subarray-sum",
          name: "Continuous Subarray Sum",
          d: "M",
          key: "continuous-subarray-sum",
          n: 523,
          f3: 36.4
        },
        {
          t: "task",
          k: "LP",
          text: "A <b>data-driven or intuition-based decision</b>",
          key: "d8-lp"
        }
      ],
      night: [
        {
          t: "lc",
          slug: "next-permutation",
          name: "Next Permutation",
          d: "M",
          key: "next-permutation",
          n: 31,
          f3: 55.7
        },
        {
          t: "lc",
          slug: "contiguous-array",
          name: "Contiguous Array",
          d: "M",
          key: "contiguous-array",
          n: 525,
          f3: 44.9,
          f30: 44.3
        }
      ]
    },
    {
      n: 9,
      phase: 2,
      title: "Binary search",
      hours: "Evening + night \xB7 ~7 h",
      weekend: false,
      coach: "Stuck for 40 minutes? Read the solution, log it, re-solve it in 3 days. That is the system working.",
      items: [
        {
          t: "lc",
          slug: "search-in-rotated-sorted-array",
          name: "Search in Rotated Sorted Array",
          d: "M",
          a: 1,
          src: [
            "lc8014509",
            "freq"
          ],
          key: "search-in-rotated-sorted-array",
          n: 33,
          f3: 59.5,
          f30: 54.4
        },
        {
          t: "lc",
          slug: "find-minimum-in-rotated-sorted-array",
          name: "Find Minimum in Rotated Sorted Array",
          d: "M",
          key: "find-minimum-in-rotated-sorted-array",
          n: 153,
          f3: 48.1
        },
        {
          t: "lc",
          slug: "koko-eating-bananas",
          name: "Koko Eating Bananas",
          d: "M",
          note: "Binary search on the answer",
          key: "koko-eating-bananas",
          n: 875,
          f3: 71.5,
          f30: 54.4
        },
        {
          t: "lc",
          slug: "find-peak-element",
          name: "Find Peak Element",
          d: "M",
          key: "find-peak-element",
          n: 162,
          f3: 22.6
        },
        {
          t: "lc",
          slug: "find-k-closest-elements",
          name: "Find K Closest Elements",
          d: "M",
          a: 2,
          src: [
            "med2022"
          ],
          key: "find-k-closest-elements",
          n: 658,
          f3: 22.6
        },
        {
          t: "lc",
          slug: "heaters",
          name: "Heaters",
          d: "M",
          a: 1,
          src: [
            "lc7035289"
          ],
          key: "heaters",
          n: 475,
          f3: 30.5
        },
        {
          t: "task",
          k: "Resume",
          text: "2-minute walkthrough of the <b>RAG failure-triage service</b>",
          key: "d9-resume"
        }
      ],
      night: [
        {
          t: "lc",
          slug: "capacity-to-ship-packages-within-d-days",
          name: "Capacity To Ship Packages Within D Days",
          d: "M",
          key: "capacity-to-ship-packages-within-d-days",
          n: 1011,
          f3: 59.5,
          f30: 44.3
        },
        {
          t: "lc",
          slug: "split-array-largest-sum",
          name: "Split Array Largest Sum",
          d: "H",
          key: "split-array-largest-sum",
          n: 410,
          f3: 55.7,
          f30: 61.7
        }
      ]
    },
    {
      n: 10,
      phase: 2,
      title: "Stacks and string parsing",
      hours: "Full day \xB7 ~11 h",
      weekend: true,
      coach: "Parse Lisp was asked in a real 2026 loop. Hard problems are just stacks of easy steps.",
      items: [
        {
          t: "lc",
          slug: "min-stack",
          name: "Min Stack",
          d: "M",
          key: "min-stack",
          n: 155,
          f3: 41
        },
        {
          t: "lc",
          slug: "daily-temperatures",
          name: "Daily Temperatures",
          d: "M",
          key: "daily-temperatures",
          n: 739,
          f3: 50.9
        },
        {
          t: "lc",
          slug: "evaluate-reverse-polish-notation",
          name: "Evaluate Reverse Polish Notation",
          d: "M",
          key: "evaluate-reverse-polish-notation",
          n: 150,
          f3: 30.5
        },
        {
          t: "lc",
          slug: "decode-string",
          name: "Decode String",
          d: "M",
          key: "decode-string",
          n: 394,
          f3: 22.6
        },
        {
          t: "lc",
          slug: "basic-calculator-ii",
          name: "Basic Calculator II",
          d: "M",
          key: "basic-calculator-ii",
          n: 227,
          f3: 36.4,
          f30: 44.3
        },
        {
          t: "lc",
          slug: "remove-all-adjacent-duplicates-in-string-ii",
          name: "Remove All Adjacent Duplicates in String II",
          d: "M",
          a: 2,
          src: [
            "gfg2022"
          ],
          key: "remove-all-adjacent-duplicates-in-string-ii",
          n: 1209,
          f3: 22.6
        },
        {
          t: "lc",
          slug: "largest-rectangle-in-histogram",
          name: "Largest Rectangle in Histogram",
          d: "H",
          a: 1,
          src: [
            "lc7621408"
          ],
          note: "A 2026 Bar Raiser asked a problem like this one",
          key: "largest-rectangle-in-histogram",
          n: 84,
          f3: 44.9,
          f30: 44.3
        },
        {
          t: "task",
          k: "LP",
          text: "<b>Owning something end to end</b> and delivering",
          src: [
            "lc8542365",
            "lc6738470"
          ],
          key: "d11-lp"
        }
      ],
      night: [
        {
          t: "lc",
          slug: "remove-k-digits",
          name: "Remove K Digits",
          d: "M",
          key: "remove-k-digits",
          n: 402,
          f3: 53.4,
          f30: 54.4
        },
        {
          t: "lc",
          slug: "longest-valid-parentheses",
          name: "Longest Valid Parentheses",
          d: "H",
          key: "longest-valid-parentheses",
          n: 32,
          f3: 50.9,
          f30: 67.4
        },
        {
          t: "lc",
          slug: "basic-calculator",
          name: "Basic Calculator",
          d: "H",
          key: "basic-calculator",
          n: 224,
          f3: 41
        }
      ]
    },
    {
      n: 11,
      phase: 2,
      title: "Linked lists + mock 1",
      hours: "Full day \xB7 ~11 h",
      weekend: true,
      coach: "Mock 1: the goal is not perfect code, it is clear thinking out loud.",
      items: [
        {
          t: "lc",
          slug: "remove-nth-node-from-end-of-list",
          name: "Remove Nth Node From End of List",
          d: "M",
          key: "remove-nth-node-from-end-of-list",
          n: 19,
          f3: 30.5,
          f30: 44.3
        },
        {
          t: "lc",
          slug: "reorder-list",
          name: "Reorder List",
          d: "M",
          key: "reorder-list",
          n: 143,
          f3: 41
        },
        {
          t: "lc",
          slug: "add-two-numbers",
          name: "Add Two Numbers",
          d: "M",
          key: "add-two-numbers",
          n: 2,
          f3: 69.3,
          f30: 67.4
        },
        {
          t: "lc",
          slug: "linked-list-cycle-ii",
          name: "Linked List Cycle II",
          d: "M",
          key: "linked-list-cycle-ii",
          n: 142,
          f3: 30.5
        },
        {
          t: "lc",
          slug: "copy-list-with-random-pointer",
          name: "Copy List with Random Pointer",
          d: "M",
          key: "copy-list-with-random-pointer",
          n: 138,
          f3: 59.5,
          f30: 54.4
        },
        {
          t: "lc",
          slug: "merge-k-sorted-lists",
          name: "Merge k Sorted Lists",
          d: "H",
          key: "merge-k-sorted-lists",
          n: 23,
          f3: 57.7,
          f30: 44.3
        },
        {
          t: "task",
          k: "Mock",
          text: "<b>Mock 1</b> (1 hour): two unseen mediums + 2 LP questions, recorded or with a friend",
          key: "d12-mock"
        },
        {
          t: "task",
          k: "Review",
          text: "Re-solve every miss in your notebook from days 4\u201310",
          key: "d12-review"
        },
        {
          t: "task",
          k: "LP",
          text: "<b>Customer obsession</b>",
          key: "d12-lp"
        }
      ],
      night: [
        {
          t: "lc",
          slug: "reverse-linked-list-ii",
          name: "Reverse Linked List II",
          d: "M",
          key: "reverse-linked-list-ii",
          n: 92,
          f3: 36.4,
          f30: 44.3
        },
        {
          t: "lc",
          slug: "rotate-list",
          name: "Rotate List",
          d: "M",
          key: "rotate-list",
          n: 61,
          f3: 36.4
        },
        {
          t: "lc",
          slug: "find-the-duplicate-number",
          name: "Find the Duplicate Number",
          d: "M",
          note: "Floyd\u2019s cycle trick on an array",
          key: "find-the-duplicate-number",
          n: 287,
          f3: 44.9
        }
      ]
    },
    {
      n: 12,
      phase: 2,
      title: "Sliding window",
      hours: "Evening + night \xB7 ~7 h",
      weekend: false,
      coach: "Shrink the window and keep only what matters. Same with distractions tonight.",
      items: [
        {
          t: "lc",
          slug: "longest-repeating-character-replacement",
          name: "Longest Repeating Character Replacement",
          d: "M",
          key: "longest-repeating-character-replacement",
          n: 424,
          f3: 22.6
        },
        {
          t: "lc",
          slug: "permutation-in-string",
          name: "Permutation in String",
          d: "M",
          key: "permutation-in-string",
          n: 567,
          f3: 41
        },
        {
          t: "lc",
          slug: "fruit-into-baskets",
          name: "Fruit Into Baskets",
          d: "M",
          key: "fruit-into-baskets",
          n: 904,
          f3: 57.7
        },
        {
          t: "lc",
          slug: "minimum-window-substring",
          name: "Minimum Window Substring",
          d: "H",
          key: "minimum-window-substring",
          n: 76,
          f3: 50.9
        },
        {
          t: "task",
          k: "LP",
          text: "<b>Simplifying a process</b>",
          key: "d10-lp"
        }
      ],
      night: [
        {
          t: "lc",
          slug: "maximum-coins-from-k-consecutive-bags",
          name: "Maximum Coins From K Consecutive Bags",
          d: "M",
          note: "Number 2 on Amazon\u2019s list for the last 3 months",
          key: "maximum-coins-from-k-consecutive-bags",
          n: 3413,
          f3: 93.1,
          f30: 100
        },
        {
          t: "lc",
          slug: "find-all-anagrams-in-a-string",
          name: "Find All Anagrams in a String",
          d: "M",
          key: "find-all-anagrams-in-a-string",
          n: 438,
          f3: 36.4
        }
      ]
    },
    {
      n: 13,
      phase: 2,
      title: "Binary trees",
      hours: "Evening + night \xB7 ~7 h",
      weekend: false,
      coach: "Interviewers hire the person who explains clearly, not the one who types fastest.",
      items: [
        {
          t: "lc",
          slug: "binary-tree-right-side-view",
          name: "Binary Tree Right Side View",
          d: "M",
          key: "binary-tree-right-side-view",
          n: 199,
          f3: 36.4,
          f30: 44.3
        },
        {
          t: "lc",
          slug: "binary-tree-zigzag-level-order-traversal",
          name: "Binary Tree Zigzag Level Order Traversal",
          d: "M",
          a: 2,
          src: [
            "gfg2022"
          ],
          key: "binary-tree-zigzag-level-order-traversal",
          n: 103
        },
        {
          t: "lc",
          slug: "validate-binary-search-tree",
          name: "Validate Binary Search Tree",
          d: "M",
          key: "validate-binary-search-tree",
          n: 98,
          f3: 44.9
        },
        {
          t: "lc",
          slug: "kth-smallest-element-in-a-bst",
          name: "Kth Smallest Element in a BST",
          d: "M",
          key: "kth-smallest-element-in-a-bst",
          n: 230
        },
        {
          t: "lc",
          slug: "construct-binary-tree-from-preorder-and-inorder-traversal",
          name: "Construct Binary Tree from Preorder and Inorder Traversal",
          d: "M",
          key: "construct-binary-tree-from-preorder-and-inorder-traversal",
          n: 105
        },
        {
          t: "lc",
          slug: "diameter-of-binary-tree",
          name: "Diameter of Binary Tree",
          d: "E",
          key: "diameter-of-binary-tree",
          n: 543,
          f3: 36.4
        },
        {
          t: "lc",
          slug: "binary-tree-maximum-path-sum",
          name: "Binary Tree Maximum Path Sum",
          d: "H",
          a: 2,
          src: [
            "gfg2022"
          ],
          key: "binary-tree-maximum-path-sum",
          n: 124,
          f3: 53.4
        },
        {
          t: "lc",
          slug: "maximum-width-of-binary-tree",
          name: "Maximum Width of Binary Tree",
          d: "M",
          a: 1,
          src: [
            "lc7035289"
          ],
          key: "maximum-width-of-binary-tree",
          n: 662,
          f3: 22.6
        },
        {
          t: "lc",
          slug: "serialize-and-deserialize-binary-tree",
          name: "Serialize and Deserialize Binary Tree",
          d: "H",
          key: "serialize-and-deserialize-binary-tree",
          n: 297,
          f3: 30.5
        },
        {
          t: "task",
          k: "LP",
          text: "<b>Handing over responsibilities</b> or helping a teammate",
          src: [
            "lc6393977",
            "lc6738470"
          ],
          key: "d13-lp"
        }
      ],
      night: [
        {
          t: "lc",
          slug: "all-nodes-distance-k-in-binary-tree",
          name: "All Nodes Distance K in Binary Tree",
          d: "M",
          key: "all-nodes-distance-k-in-binary-tree",
          n: 863,
          f3: 41
        },
        {
          t: "lc",
          slug: "house-robber-iii",
          name: "House Robber III",
          d: "M",
          key: "house-robber-iii",
          n: 337,
          f3: 30.5
        }
      ]
    },
    {
      n: 14,
      phase: 2,
      title: "Tries, heaps and design",
      hours: "Evening + night \xB7 ~7 h",
      weekend: false,
      coach: "LRU Cache from scratch today, from memory on Day 21, timed on Day 24. That is how \u201Casked\u201D becomes \u201Ceasy\u201D.",
      items: [
        {
          t: "lc",
          slug: "implement-trie-prefix-tree",
          name: "Implement Trie (Prefix Tree)",
          d: "M",
          a: 1,
          src: [
            "roundz"
          ],
          key: "implement-trie-prefix-tree",
          n: 208,
          f3: 22.6
        },
        {
          t: "lc",
          slug: "design-add-and-search-words-data-structure",
          name: "Design Add and Search Words Data Structure",
          d: "M",
          key: "design-add-and-search-words-data-structure",
          n: 211,
          f3: 22.6
        },
        {
          t: "lc",
          slug: "word-search-ii",
          name: "Word Search II",
          d: "H",
          a: 2,
          src: [
            "med2022"
          ],
          note: "Asked as a variant: count a word\u2019s occurrences in a grid",
          key: "word-search-ii",
          n: 212,
          f3: 36.4,
          f30: 44.3
        },
        {
          t: "lc",
          slug: "kth-largest-element-in-an-array",
          name: "Kth Largest Element in an Array",
          d: "M",
          key: "kth-largest-element-in-an-array",
          n: 215,
          f3: 50.9
        },
        {
          t: "lc",
          slug: "find-median-from-data-stream",
          name: "Find Median from Data Stream",
          d: "H",
          key: "find-median-from-data-stream",
          n: 295,
          f3: 55.7,
          f30: 54.4
        },
        {
          t: "lc",
          slug: "lru-cache",
          name: "LRU Cache",
          d: "M",
          a: 1,
          src: [
            "rd1",
            "lc7621408",
            "freq"
          ],
          note: "From scratch: hash map + doubly linked list",
          key: "lru-cache",
          n: 146,
          f3: 72.4,
          f30: 67.4
        },
        {
          t: "lc",
          slug: "insert-delete-getrandom-o1",
          name: "Insert Delete GetRandom O(1)",
          d: "M",
          key: "insert-delete-getrandom-o1",
          n: 380,
          f3: 44.9
        },
        {
          t: "lc",
          slug: "time-based-key-value-store",
          name: "Time Based Key-Value Store",
          d: "M",
          key: "time-based-key-value-store",
          n: 981,
          f3: 30.5
        },
        {
          t: "task",
          k: "Resume",
          text: "10-minute deep dive of the <b>RAG failure-triage service</b>",
          key: "d14-resume"
        }
      ],
      night: [
        {
          t: "lc",
          slug: "search-suggestions-system",
          name: "Search Suggestions System",
          d: "M",
          key: "search-suggestions-system",
          n: 1268,
          f3: 22.6,
          f30: 44.3
        }
      ]
    },
    {
      n: 15,
      phase: 2,
      title: "Graphs I: BFS, DFS, topological sort",
      hours: "Evening + night \xB7 ~7 h",
      weekend: false,
      coach: "Rotting Oranges came up in 3 real interviews. By tonight you will know it cold.",
      items: [
        {
          t: "lc",
          slug: "max-area-of-island",
          name: "Max Area of Island",
          d: "M",
          key: "max-area-of-island",
          n: 695,
          f3: 22.6
        },
        {
          t: "lc",
          slug: "clone-graph",
          name: "Clone Graph",
          d: "M",
          key: "clone-graph",
          n: 133,
          f3: 22.6,
          f30: 44.3
        },
        {
          t: "lc",
          slug: "pacific-atlantic-water-flow",
          name: "Pacific Atlantic Water Flow",
          d: "M",
          key: "pacific-atlantic-water-flow",
          n: 417,
          f3: 36.4
        },
        {
          t: "lc",
          slug: "course-schedule",
          name: "Course Schedule",
          d: "M",
          a: 1,
          src: [
            "lc7154883",
            "freq"
          ],
          key: "course-schedule",
          n: 207,
          f3: 64.3
        },
        {
          t: "lc",
          slug: "course-schedule-ii",
          name: "Course Schedule II",
          d: "M",
          a: 1,
          src: [
            "lc6393977",
            "lc7621408"
          ],
          key: "course-schedule-ii",
          n: 210,
          f3: 48.1,
          f30: 54.4
        },
        {
          t: "lc",
          slug: "rotting-oranges",
          name: "Rotting Oranges",
          d: "M",
          a: 1,
          src: [
            "lc8542365",
            "roundz",
            "med2022"
          ],
          note: "Reported in 3 interviews",
          key: "rotting-oranges",
          n: 994,
          f3: 69.3,
          f30: 44.3
        },
        {
          t: "task",
          k: "LP",
          text: "A <b>failure</b> or a blunder, and what you learned from it",
          src: [
            "gfg2022",
            "roundz"
          ],
          key: "d15-lp"
        }
      ],
      night: [
        {
          t: "lc",
          slug: "evaluate-division",
          name: "Evaluate Division",
          d: "M",
          key: "evaluate-division",
          n: 399,
          f3: 44.9,
          f30: 44.3
        },
        {
          t: "lc",
          slug: "bus-routes",
          name: "Bus Routes",
          d: "H",
          key: "bus-routes",
          n: 815,
          f3: 36.4,
          f30: 54.4
        }
      ]
    },
    {
      n: 16,
      phase: 2,
      title: "Graphs II: shortest paths and union-find",
      hours: "Evening + night \xB7 ~7 h",
      weekend: false,
      coach: "Your CI pipeline went from unstable to a Star Award one fix at a time. This plan works the same way.",
      items: [
        {
          t: "lc",
          slug: "word-ladder",
          name: "Word Ladder",
          d: "H",
          a: 1,
          src: [
            "lc7035289",
            "freq"
          ],
          key: "word-ladder",
          n: 127,
          f3: 50.9
        },
        {
          t: "lc",
          slug: "network-delay-time",
          name: "Network Delay Time",
          d: "M",
          note: "Dijkstra",
          key: "network-delay-time",
          n: 743
        },
        {
          t: "lc",
          slug: "cheapest-flights-within-k-stops",
          name: "Cheapest Flights Within K Stops",
          d: "M",
          key: "cheapest-flights-within-k-stops",
          n: 787,
          f3: 41
        },
        {
          t: "lc",
          slug: "number-of-provinces",
          name: "Number of Provinces",
          d: "M",
          note: "Union-find",
          key: "number-of-provinces",
          n: 547,
          f3: 36.4
        },
        {
          t: "lc",
          slug: "redundant-connection",
          name: "Redundant Connection",
          d: "M",
          note: "Union-find",
          key: "redundant-connection",
          n: 684
        },
        {
          t: "lc",
          slug: "min-cost-to-connect-all-points",
          name: "Min Cost to Connect All Points",
          d: "M",
          note: "Minimum spanning tree",
          key: "min-cost-to-connect-all-points",
          n: 1584
        },
        {
          t: "task",
          k: "Resume",
          text: "Deep dives of <b>CRV</b> and the <b>Kubernetes KPI pod and ELK pipelines</b>",
          key: "d16-resume"
        }
      ],
      night: [
        {
          t: "lc",
          slug: "satisfiability-of-equality-equations",
          name: "Satisfiability of Equality Equations",
          d: "M",
          key: "satisfiability-of-equality-equations",
          n: 990,
          f3: 36.4
        },
        {
          t: "lc",
          slug: "single-threaded-cpu",
          name: "Single-Threaded CPU",
          d: "M",
          note: "Heap-based scheduling, useful for the \u201Cschedule processes\u201D design question",
          key: "single-threaded-cpu",
          n: 1834,
          f3: 36.4
        }
      ]
    },
    {
      n: 17,
      phase: 2,
      title: "Greedy and intervals + mock 2",
      hours: "Full day \xB7 ~11 h",
      weekend: true,
      coach: "Take the best step available. Greedy works for intervals and for Saturdays.",
      items: [
        {
          t: "lc",
          slug: "jump-game",
          name: "Jump Game",
          d: "M",
          a: 1,
          src: [
            "lc8029194"
          ],
          key: "jump-game",
          n: 55,
          f3: 36.4
        },
        {
          t: "lc",
          slug: "jump-game-ii",
          name: "Jump Game II",
          d: "M",
          a: 1,
          src: [
            "lc8029194"
          ],
          key: "jump-game-ii",
          n: 45,
          f3: 41
        },
        {
          t: "lc",
          slug: "gas-station",
          name: "Gas Station",
          d: "M",
          key: "gas-station",
          n: 134,
          f3: 36.4
        },
        {
          t: "lc",
          slug: "partition-labels",
          name: "Partition Labels",
          d: "M",
          key: "partition-labels",
          n: 763,
          f3: 22.6
        },
        {
          t: "lc",
          slug: "task-scheduler",
          name: "Task Scheduler",
          d: "M",
          key: "task-scheduler",
          n: 621,
          f3: 59.5,
          f30: 61.7
        },
        {
          t: "lc",
          slug: "merge-intervals",
          name: "Merge Intervals",
          d: "M",
          key: "merge-intervals",
          n: 56,
          f3: 72.4,
          f30: 61.7
        },
        {
          t: "lc",
          slug: "non-overlapping-intervals",
          name: "Non-overlapping Intervals",
          d: "M",
          key: "non-overlapping-intervals",
          n: 435,
          f3: 36.4
        },
        {
          t: "lc",
          slug: "meeting-rooms-ii",
          name: "Meeting Rooms II",
          d: "M",
          prem: true,
          key: "meeting-rooms-ii",
          n: 253,
          f3: 50.9
        },
        {
          t: "lc",
          slug: "maximum-length-of-pair-chain",
          name: "Maximum Length of Pair Chain",
          d: "M",
          a: 1,
          src: [
            "lc7621408"
          ],
          key: "maximum-length-of-pair-chain",
          n: 646
        },
        {
          t: "task",
          k: "GenAI",
          text: "Answers to \u201CHow do you use GenAI in your workflow?\u201D and \u201CWhich use cases?\u201D",
          src: [
            "lc8546875",
            "rd1"
          ],
          key: "d17-genai"
        },
        {
          t: "task",
          k: "Mock",
          text: "<b>Mock 2</b>, Round 1 format: a BFS or tree problem + a parsing or binary-search problem + a deadline LP question",
          key: "d18-mock"
        }
      ],
      night: [
        {
          t: "lc",
          slug: "candy",
          name: "Candy",
          d: "H",
          key: "candy",
          n: 135,
          f3: 44.9
        },
        {
          t: "lc",
          slug: "car-pooling",
          name: "Car Pooling",
          d: "M",
          key: "car-pooling",
          n: 1094,
          f3: 36.4
        }
      ]
    },
    {
      n: 18,
      phase: 2,
      title: "Dynamic programming I + mock 3",
      hours: "Full day \xB7 ~11 h",
      weekend: true,
      coach: "DP is remembering what you already solved. So is your mistakes notebook.",
      items: [
        {
          t: "lc",
          slug: "coin-change",
          name: "Coin Change",
          d: "M",
          key: "coin-change",
          n: 322,
          f3: 48.1,
          f30: 61.7
        },
        {
          t: "lc",
          slug: "coin-change-ii",
          name: "Coin Change II",
          d: "M",
          key: "coin-change-ii",
          n: 518
        },
        {
          t: "lc",
          slug: "partition-equal-subset-sum",
          name: "Partition Equal Subset Sum",
          d: "M",
          a: 1,
          src: [
            "rd1"
          ],
          key: "partition-equal-subset-sum",
          n: 416,
          f3: 36.4
        },
        {
          t: "lc",
          slug: "longest-increasing-subsequence",
          name: "Longest Increasing Subsequence",
          d: "M",
          key: "longest-increasing-subsequence",
          n: 300,
          f3: 30.5
        },
        {
          t: "lc",
          slug: "word-break",
          name: "Word Break",
          d: "M",
          key: "word-break",
          n: 139,
          f3: 44.9,
          f30: 44.3
        },
        {
          t: "lc",
          slug: "decode-ways",
          name: "Decode Ways",
          d: "M",
          key: "decode-ways",
          n: 91
        },
        {
          t: "task",
          k: "Mock",
          text: "<b>Mock 3</b>, Round 2 format: binary search on the answer + 1-D DP + a project deep dive",
          key: "d19-mock"
        },
        {
          t: "task",
          k: "Review",
          text: "Re-solve every miss in your notebook from days 11\u201317",
          key: "d19-review"
        },
        {
          t: "task",
          k: "Resume",
          text: "Deep dives of <b>TC Executor</b>, the <b>Core-Stacks CI pipeline</b> and the <b>EventLogging fix</b>",
          key: "d18-resume"
        }
      ],
      night: [
        {
          t: "lc",
          slug: "longest-palindromic-substring",
          name: "Longest Palindromic Substring",
          d: "M",
          note: "Number 9 on Amazon\u2019s list for the last 3 months",
          key: "longest-palindromic-substring",
          n: 5,
          f3: 71.5,
          f30: 54.4
        },
        {
          t: "lc",
          slug: "maximum-product-subarray",
          name: "Maximum Product Subarray",
          d: "M",
          key: "maximum-product-subarray",
          n: 152,
          f3: 41,
          f30: 44.3
        },
        {
          t: "lc",
          slug: "interleaving-string",
          name: "Interleaving String",
          d: "M",
          key: "interleaving-string",
          n: 97,
          f3: 50.9,
          f30: 54.4
        }
      ]
    },
    {
      n: 19,
      phase: 2,
      title: "DP II and backtracking",
      hours: "Evening + night \xB7 ~7 h",
      weekend: false,
      coach: "Every recursion needs a base case. Yours is showing up every day.",
      items: [
        {
          t: "lc",
          slug: "unique-paths",
          name: "Unique Paths",
          d: "M",
          a: 1,
          src: [
            "lc7035289"
          ],
          note: "Then the asked variant: a robot moving only right or down collects points; return the maximum total (recursion \u2192 memo \u2192 table)",
          key: "unique-paths",
          n: 62,
          f3: 30.5
        },
        {
          t: "lc",
          slug: "longest-common-subsequence",
          name: "Longest Common Subsequence",
          d: "M",
          key: "longest-common-subsequence",
          n: 1143
        },
        {
          t: "lc",
          slug: "edit-distance",
          name: "Edit Distance",
          d: "M",
          key: "edit-distance",
          n: 72
        },
        {
          t: "lc",
          slug: "best-time-to-buy-and-sell-stock-with-cooldown",
          name: "Best Time to Buy and Sell Stock with Cooldown",
          d: "M",
          note: "State-machine DP",
          key: "best-time-to-buy-and-sell-stock-with-cooldown",
          n: 309,
          f3: 22.6
        },
        {
          t: "lc",
          slug: "subsets",
          name: "Subsets",
          d: "M",
          key: "subsets",
          n: 78,
          f3: 53.4
        },
        {
          t: "lc",
          slug: "permutations",
          name: "Permutations",
          d: "M",
          key: "permutations",
          n: 46,
          f3: 44.9,
          f30: 44.3
        },
        {
          t: "lc",
          slug: "combination-sum",
          name: "Combination Sum",
          d: "M",
          key: "combination-sum",
          n: 39,
          f3: 22.6
        },
        {
          t: "lc",
          slug: "word-search",
          name: "Word Search",
          d: "M",
          key: "word-search",
          n: 79,
          f3: 30.5,
          f30: 44.3
        },
        {
          t: "task",
          k: "GenAI",
          text: "Answers on checking AI output and AI-written code, preferred models, and which tasks you give to GenAI",
          src: [
            "lc7724048",
            "lc8014509",
            "rd1"
          ],
          key: "d19-genai"
        }
      ],
      night: [
        {
          t: "lc",
          slug: "letter-combinations-of-a-phone-number",
          name: "Letter Combinations of a Phone Number",
          d: "M",
          key: "letter-combinations-of-a-phone-number",
          n: 17,
          f3: 44.9
        },
        {
          t: "lc",
          slug: "palindrome-partitioning",
          name: "Palindrome Partitioning",
          d: "M",
          key: "palindrome-partitioning",
          n: 131,
          f3: 36.4
        },
        {
          t: "lc",
          slug: "predict-the-winner",
          name: "Predict the Winner",
          d: "M",
          key: "predict-the-winner",
          n: 486,
          f3: 41
        }
      ]
    },
    {
      n: 20,
      phase: 3,
      title: "Asked set A",
      hours: "Evening + night \xB7 ~7 h",
      weekend: false,
      coach: "Phase 3: these are the problems from real loops. You are practising the actual interview now.",
      items: [
        {
          t: "lc",
          slug: "vertical-order-traversal-of-a-binary-tree",
          name: "Vertical Order Traversal of a Binary Tree",
          d: "H",
          a: 1,
          src: [
            "rd1"
          ],
          note: "Then code the vertical sum version that was asked",
          key: "vertical-order-traversal-of-a-binary-tree",
          n: 987
        },
        {
          t: "lc",
          slug: "path-sum-ii",
          name: "Path Sum II",
          d: "M",
          key: "path-sum-ii",
          n: 113,
          f3: 30.5
        },
        {
          t: "lc",
          slug: "path-sum-iii",
          name: "Path Sum III",
          d: "M",
          a: 1,
          src: [
            "lc8029194"
          ],
          note: "Closest match to a 2026 \u201Ctree path sum with conditions\u201D question",
          key: "path-sum-iii",
          n: 437,
          f3: 30.5
        },
        {
          t: "lc",
          slug: "random-pick-with-weight",
          name: "Random Pick with Weight",
          d: "M",
          a: 1,
          src: [
            "rd1"
          ],
          key: "random-pick-with-weight",
          n: 528,
          f3: 36.4
        },
        {
          t: "lc",
          slug: "parse-lisp-expression",
          name: "Parse Lisp Expression",
          d: "H",
          a: 1,
          src: [
            "lc8542365"
          ],
          note: "Stack + hash maps",
          key: "parse-lisp-expression",
          n: 736
        },
        {
          t: "lc",
          slug: "detonate-the-maximum-bombs",
          name: "Detonate the Maximum Bombs",
          d: "M",
          a: 1,
          src: [
            "lc7724048"
          ],
          note: "Follow-up asked: the directed-graph version",
          key: "detonate-the-maximum-bombs",
          n: 2101
        },
        {
          t: "lc",
          slug: "sliding-window-maximum",
          name: "Sliding Window Maximum",
          d: "H",
          a: 1,
          src: [
            "lc7154883"
          ],
          note: "Asked wrapped in a story",
          key: "sliding-window-maximum",
          n: 239,
          f3: 55.7
        }
      ],
      night: [
        {
          t: "lc",
          slug: "rotate-image",
          name: "Rotate Image",
          d: "M",
          key: "rotate-image",
          n: 48,
          f3: 48.1
        },
        {
          t: "lc",
          slug: "spiral-matrix",
          name: "Spiral Matrix",
          d: "M",
          key: "spiral-matrix",
          n: 54,
          f3: 41,
          f30: 44.3
        }
      ]
    },
    {
      n: 21,
      phase: 3,
      title: "Asked set B",
      hours: "Evening + night \xB7 ~7 h",
      weekend: false,
      coach: "\u201CWork hard. Have fun. Make history.\u201D That was Amazon\u2019s early motto. Today is the work-hard part.",
      items: [
        {
          t: "lc",
          slug: "most-profitable-path-in-a-tree",
          name: "Most Profitable Path in a Tree",
          d: "M",
          a: 1,
          src: [
            "rd1"
          ],
          key: "most-profitable-path-in-a-tree",
          n: 2467,
          f3: 22.6
        },
        {
          t: "lc",
          slug: "lowest-common-ancestor-of-a-binary-tree",
          name: "Lowest Common Ancestor of a Binary Tree",
          d: "M",
          a: 1,
          src: [
            "lc8014509",
            "freq"
          ],
          key: "lowest-common-ancestor-of-a-binary-tree",
          n: 236,
          f3: 68.2,
          f30: 75.9
        },
        {
          t: "lc",
          slug: "lowest-common-ancestor-of-a-binary-search-tree",
          name: "Lowest Common Ancestor of a Binary Search Tree",
          d: "M",
          a: 1,
          src: [
            "lc7981646",
            "med2022"
          ],
          key: "lowest-common-ancestor-of-a-binary-search-tree",
          n: 235,
          f3: 22.6
        },
        {
          t: "lc",
          slug: "maximize-the-confusion-of-an-exam",
          name: "Maximize the Confusion of an Exam",
          d: "M",
          a: 1,
          src: [
            "lc8542365"
          ],
          key: "maximize-the-confusion-of-an-exam",
          n: 2024,
          f3: 22.6
        },
        {
          t: "lc",
          slug: "magnetic-force-between-two-balls",
          name: "Magnetic Force Between Two Balls",
          d: "M",
          a: 1,
          src: [
            "lc7724048"
          ],
          note: "Asked as \u201CAggressive Cows\u201D",
          key: "magnetic-force-between-two-balls",
          n: 1552,
          f3: 36.4
        },
        {
          t: "lc",
          slug: "house-robber-ii",
          name: "House Robber II",
          d: "M",
          a: 1,
          src: [
            "lc8029194"
          ],
          key: "house-robber-ii",
          n: 213,
          f3: 22.6
        },
        {
          t: "lc",
          slug: "single-element-in-a-sorted-array",
          name: "Single Element in a Sorted Array",
          d: "M",
          a: 1,
          src: [
            "lc7154883",
            "freq"
          ],
          key: "single-element-in-a-sorted-array",
          n: 540,
          f3: 55.7,
          f30: 54.4
        },
        {
          t: "lc",
          slug: "lru-cache",
          name: "LRU Cache",
          d: "M",
          a: 1,
          src: [
            "rd1",
            "lc7621408",
            "freq"
          ],
          note: "Again, from memory",
          key: "lru-cache--2",
          n: 146,
          f3: 72.4,
          f30: 67.4
        },
        {
          t: "lc",
          slug: "lfu-cache",
          name: "LFU Cache",
          d: "H",
          key: "lfu-cache",
          n: 460,
          f3: 36.4,
          f30: 44.3
        }
      ],
      night: [
        {
          t: "lc",
          slug: "minimum-operations-to-reduce-x-to-zero",
          name: "Minimum Operations to Reduce X to Zero",
          d: "M",
          key: "minimum-operations-to-reduce-x-to-zero",
          n: 1658,
          f3: 30.5,
          f30: 54.4
        },
        {
          t: "lc",
          slug: "count-number-of-nice-subarrays",
          name: "Count Number of Nice Subarrays",
          d: "M",
          key: "count-number-of-nice-subarrays",
          n: 1248,
          f3: 41
        }
      ]
    },
    {
      n: 22,
      phase: 3,
      title: "Asked set C",
      hours: "Evening + night \xB7 ~7 h",
      weekend: false,
      coach: "Two weeks ago these looked hard. Notice how many feel familiar now.",
      items: [
        {
          t: "lc",
          slug: "maximum-sum-circular-subarray",
          name: "Maximum Sum Circular Subarray",
          d: "M",
          a: 1,
          src: [
            "lc8014509"
          ],
          key: "maximum-sum-circular-subarray",
          n: 918,
          f3: 22.6
        },
        {
          t: "lc",
          slug: "maximum-good-subarray-sum",
          name: "Maximum Good Subarray Sum",
          d: "M",
          a: 1,
          src: [
            "lc8014509"
          ],
          note: "Asked as: the maximum subarray sum from i to j where |a[i] \u2212 a[j]| = k",
          key: "maximum-good-subarray-sum",
          n: 3026
        },
        {
          t: "lc",
          slug: "next-greater-element-i",
          name: "Next Greater Element I",
          d: "E",
          a: 1,
          src: [
            "lc7724048"
          ],
          key: "next-greater-element-i",
          n: 496,
          f3: 48.1
        },
        {
          t: "lc",
          slug: "next-greater-element-ii",
          name: "Next Greater Element II",
          d: "M",
          a: 1,
          src: [
            "lc7724048"
          ],
          key: "next-greater-element-ii",
          n: 503,
          f3: 48.1
        },
        {
          t: "lc",
          slug: "longest-substring-with-at-most-k-distinct-characters",
          name: "Longest Substring with At Most K Distinct Characters",
          d: "M",
          a: 1,
          prem: true,
          src: [
            "lc6393977"
          ],
          key: "longest-substring-with-at-most-k-distinct-characters",
          n: 340
        },
        {
          t: "lc",
          slug: "reverse-pairs",
          name: "Reverse Pairs",
          d: "H",
          a: 1,
          src: [
            "lc6393977"
          ],
          note: "Asked as \u201Ccount inversions\u201D: code the merge-sort count first",
          key: "reverse-pairs",
          n: 493,
          f3: 36.4
        }
      ],
      night: [
        {
          t: "lc",
          slug: "4sum",
          name: "4Sum",
          d: "M",
          key: "4sum",
          n: 18,
          f3: 48.1,
          f30: 44.3
        },
        {
          t: "lc",
          slug: "3sum-closest",
          name: "3Sum Closest",
          d: "M",
          key: "3sum-closest",
          n: 16,
          f3: 36.4,
          f30: 44.3
        }
      ]
    },
    {
      n: 23,
      phase: 3,
      title: "Asked set D",
      hours: "Evening + night \xB7 ~7 h",
      weekend: false,
      coach: "Brute force first, then better, then best. True for problems, true for you.",
      items: [
        {
          t: "lc",
          slug: "best-time-to-buy-and-sell-stock-iii",
          name: "Best Time to Buy and Sell Stock III",
          d: "H",
          a: 1,
          src: [
            "lc8542365"
          ],
          key: "best-time-to-buy-and-sell-stock-iii",
          n: 123,
          f3: 22.6
        },
        {
          t: "lc",
          slug: "best-time-to-buy-and-sell-stock-iv",
          name: "Best Time to Buy and Sell Stock IV",
          d: "H",
          a: 1,
          src: [
            "lc8542365"
          ],
          note: "The candidate gave the general K-transactions solution",
          key: "best-time-to-buy-and-sell-stock-iv",
          n: 188
        },
        {
          t: "task",
          k: "Ladder",
          text: "The asked ladder: Two Sum \u2192 pair sum \u2264 X \u2192 buy any items with total price \u2264 X (0/1 knapsack)",
          a: 1,
          src: [
            "rd1"
          ],
          key: "d23-ladder"
        },
        {
          t: "lc",
          slug: "reverse-nodes-in-k-group",
          name: "Reverse Nodes in k-Group",
          d: "H",
          key: "reverse-nodes-in-k-group",
          n: 25,
          f3: 44.9
        },
        {
          t: "lc",
          slug: "k-closest-points-to-origin",
          name: "K Closest Points to Origin",
          d: "M",
          a: 1,
          src: [
            "roundz"
          ],
          key: "k-closest-points-to-origin",
          n: 973,
          f3: 44.9
        },
        {
          t: "lc",
          slug: "minimum-cost-to-connect-sticks",
          name: "Minimum Cost to Connect Sticks",
          d: "M",
          prem: true,
          note: "Connect ropes at minimum cost",
          key: "minimum-cost-to-connect-sticks",
          n: 1167
        }
      ],
      night: [
        {
          t: "lc",
          slug: "separate-black-and-white-balls",
          name: "Separate Black and White Balls",
          d: "M",
          key: "separate-black-and-white-balls",
          n: 2938,
          f3: 53.4,
          f30: 54.4
        },
        {
          t: "lc",
          slug: "largest-number",
          name: "Largest Number",
          d: "M",
          key: "largest-number",
          n: 179,
          f3: 41
        }
      ]
    },
    {
      n: 24,
      phase: 3,
      title: "Implementations + Bar Raiser rehearsal",
      hours: "Full day \xB7 ~11 h",
      weekend: true,
      coach: "The Bar Raiser asks how you knew it would work. Your numbers answer that: 20%+ debuggability, same-day bug closure.",
      items: [
        {
          t: "lc",
          slug: "insert-into-a-binary-search-tree",
          name: "Insert into a Binary Search Tree",
          d: "M",
          a: 1,
          src: [
            "roundz"
          ],
          note: "Part of a BST from scratch: insert, delete and search",
          key: "insert-into-a-binary-search-tree--2",
          n: 701
        },
        {
          t: "lc",
          slug: "delete-node-in-a-bst",
          name: "Delete Node in a BST",
          d: "M",
          a: 1,
          src: [
            "roundz"
          ],
          key: "delete-node-in-a-bst",
          n: 450,
          f3: 30.5
        },
        {
          t: "lc",
          slug: "implement-trie-prefix-tree",
          name: "Implement Trie (Prefix Tree)",
          d: "M",
          a: 1,
          src: [
            "roundz"
          ],
          note: "From memory, timed",
          key: "implement-trie-prefix-tree--2",
          n: 208,
          f3: 22.6
        },
        {
          t: "lc",
          slug: "lru-cache",
          name: "LRU Cache",
          d: "M",
          a: 1,
          src: [
            "rd1",
            "lc7621408",
            "freq"
          ],
          note: "From memory, timed",
          key: "lru-cache--3",
          n: 146,
          f3: 72.4,
          f30: 67.4
        },
        {
          t: "lc",
          slug: "design-circular-queue",
          name: "Design Circular Queue",
          d: "M",
          a: 2,
          src: [
            "med2022"
          ],
          key: "design-circular-queue",
          n: 622
        },
        {
          t: "task",
          k: "LLD",
          text: "Design a <b>process or job scheduler</b>: job class, priority queue, worker threads; follow-ups on locking, deadlock and synchronisation",
          a: 1,
          src: [
            "lc8014509",
            "lc6738470"
          ],
          key: "d24-lld"
        },
        {
          t: "task",
          k: "Mock",
          text: "Bar Raiser rehearsal: a friend grills you for 45 minutes on one project and your LP stories",
          src: [
            "lc8542365",
            "lc7724048"
          ],
          key: "d26-br"
        }
      ],
      night: [
        {
          t: "lc",
          slug: "implement-rand10-using-rand7",
          name: "Implement Rand10() Using Rand7()",
          d: "M",
          key: "implement-rand10-using-rand7",
          n: 470,
          f3: 30.5,
          f30: 44.3
        },
        {
          t: "lc",
          slug: "maximum-white-tiles-covered-by-a-carpet",
          name: "Maximum White Tiles Covered by a Carpet",
          d: "M",
          key: "maximum-white-tiles-covered-by-a-carpet",
          n: 2271,
          f3: 44.9,
          f30: 44.3
        }
      ]
    },
    {
      n: 25,
      phase: 3,
      title: "Full mock day + hard practice",
      hours: "Full day \xB7 ~11 h",
      weekend: true,
      coach: "Three mocks today. Pressure now makes the real loop feel like practice.",
      items: [
        {
          t: "task",
          k: "Mock",
          text: "<b>Mock 4</b>, Round 1 format: two DSA problems + LP questions",
          key: "d25-mock4"
        },
        {
          t: "task",
          k: "Mock",
          text: "<b>Mock 5</b>, Round 2 format: two DSA problems + a resume project deep dive",
          key: "d25-mock5"
        },
        {
          t: "task",
          k: "Mock",
          text: "<b>Mock 6</b>, hiring-manager format: one DSA ladder + GenAI questions + the one-hour production-incident scenario",
          src: [
            "lc8029194"
          ],
          key: "d25-mock6"
        },
        {
          t: "lc",
          slug: "trapping-rain-water",
          name: "Trapping Rain Water",
          d: "H",
          note: "Number 4 on Amazon\u2019s list for the last 3 months",
          key: "trapping-rain-water",
          n: 42,
          f3: 79.8,
          f30: 79.3
        },
        {
          t: "lc",
          slug: "median-of-two-sorted-arrays",
          name: "Median of Two Sorted Arrays",
          d: "H",
          a: 1,
          src: [
            "lc8029194",
            "freq"
          ],
          note: "A 2026 hiring-manager round asked a hard binary-search problem like this one",
          key: "median-of-two-sorted-arrays",
          n: 4,
          f3: 71.5,
          f30: 61.7
        },
        {
          t: "task",
          k: "Resume",
          text: "Rehearse the 10-minute version of every resume item",
          key: "d25-resume"
        }
      ],
      night: [
        {
          t: "lc",
          slug: "first-missing-positive",
          name: "First Missing Positive",
          d: "H",
          key: "first-missing-positive",
          n: 41,
          f3: 30.5
        },
        {
          t: "lc",
          slug: "maximal-rectangle",
          name: "Maximal Rectangle",
          d: "H",
          key: "maximal-rectangle",
          n: 85,
          f3: 30.5
        },
        {
          t: "lc",
          slug: "sum-of-subarray-minimums",
          name: "Sum of Subarray Minimums",
          d: "M",
          key: "sum-of-subarray-minimums",
          n: 907,
          f3: 30.5
        }
      ]
    },
    {
      n: 26,
      phase: 3,
      title: "Hard practice and LLD",
      hours: "Evening + night \xB7 ~7 h",
      weekend: false,
      coach: "Hard problems don\u2019t care how you feel. Start with the brute force and keep moving.",
      items: [
        {
          t: "lc",
          slug: "n-queens",
          name: "N-Queens",
          d: "H",
          key: "n-queens",
          n: 51,
          f3: 44.9,
          f30: 44.3
        },
        {
          t: "lc",
          slug: "minimum-window-substring",
          name: "Minimum Window Substring",
          d: "H",
          note: "Re-solve without looking",
          key: "minimum-window-substring--2",
          n: 76,
          f3: 50.9
        },
        {
          t: "lc",
          slug: "largest-rectangle-in-histogram",
          name: "Largest Rectangle in Histogram",
          d: "H",
          a: 1,
          src: [
            "lc7621408"
          ],
          note: "Re-solve without looking",
          key: "largest-rectangle-in-histogram--2",
          n: 84,
          f3: 44.9,
          f30: 44.3
        },
        {
          t: "task",
          k: "LLD",
          text: "Design a <b>board game</b> (Snake and Ladder or Tic-Tac-Toe): classes for the board, players and moves",
          a: 1,
          src: [
            "lc6813913"
          ],
          key: "d26-lld1"
        },
        {
          t: "task",
          k: "LLD",
          text: "Sketch a <b>parking lot</b> and a <b>rate limiter</b>: classes and key methods, 30 minutes each",
          key: "d26-lld2"
        }
      ],
      night: [
        {
          t: "lc",
          slug: "integer-to-english-words",
          name: "Integer to English Words",
          d: "H",
          key: "integer-to-english-words",
          n: 273,
          f3: 41,
          f30: 61.7
        },
        {
          t: "lc",
          slug: "word-break-ii",
          name: "Word Break II",
          d: "H",
          key: "word-break-ii",
          n: 140,
          f3: 30.5,
          f30: 44.3
        },
        {
          t: "lc",
          slug: "smallest-range-covering-elements-from-k-lists",
          name: "Smallest Range Covering Elements from K Lists",
          d: "H",
          key: "smallest-range-covering-elements-from-k-lists",
          n: 632,
          f3: 30.5,
          f30: 44.3
        }
      ]
    },
    {
      n: 27,
      phase: 3,
      title: "Bits and math",
      hours: "Evening + night \xB7 ~7 h",
      weekend: false,
      coach: "Small bits, big result. Two days left.",
      items: [
        {
          t: "lc",
          slug: "single-number",
          name: "Single Number",
          d: "E",
          key: "single-number",
          n: 136,
          f3: 44.9,
          f30: 44.3
        },
        {
          t: "lc",
          slug: "number-of-1-bits",
          name: "Number of 1 Bits",
          d: "E",
          key: "number-of-1-bits",
          n: 191,
          f3: 22.6
        },
        {
          t: "lc",
          slug: "counting-bits",
          name: "Counting Bits",
          d: "E",
          key: "counting-bits",
          n: 338
        },
        {
          t: "lc",
          slug: "powx-n",
          name: "Pow(x, n)",
          d: "M",
          key: "powx-n",
          n: 50,
          f3: 36.4
        },
        {
          t: "lc",
          slug: "count-beautiful-splits-in-an-array",
          name: "Count Beautiful Splits in an Array",
          d: "M",
          a: 1,
          src: [
            "lc7035289"
          ],
          key: "count-beautiful-splits-in-an-array",
          n: 3388
        },
        {
          t: "task",
          k: "LP",
          text: "Say every LP story out loud, each under 2 minutes",
          key: "d27-lp"
        }
      ],
      night: [
        {
          t: "lc",
          slug: "divide-two-integers",
          name: "Divide Two Integers",
          d: "M",
          key: "divide-two-integers",
          n: 29,
          f3: 44.9,
          f30: 54.4
        },
        {
          t: "lc",
          slug: "string-to-integer-atoi",
          name: "String to Integer (atoi)",
          d: "M",
          key: "string-to-integer-atoi",
          n: 8,
          f3: 44.9,
          f30: 44.3
        }
      ]
    },
    {
      n: 28,
      phase: 3,
      title: "Final revision",
      hours: "Light day \xB7 ~4 h, then sleep",
      weekend: false,
      coach: "You did the work. Sleep early tonight; rested you interviews better than tired you.",
      items: [
        {
          t: "task",
          k: "Review",
          text: "Re-solve every problem in the mistakes notebook without looking",
          key: "d28-review"
        },
        {
          t: "task",
          k: "Notes",
          text: "One-page revision sheet: pattern \u2192 code template \u2192 complexity",
          key: "d28-sheet"
        },
        {
          t: "task",
          k: "Review",
          text: "Interview-day checklist ready (near the bottom of this page)",
          key: "d28-checklist"
        },
        {
          t: "task",
          k: "Rest",
          text: "Sleep early tonight. Memory consolidates during sleep, and the call can come any day now.",
          key: "d28-sleep"
        }
      ],
      night: []
    }
  ]
};

// src/data/amazon/freq.json
var freq_default = [
  {
    rank: 1,
    slug: "two-sum",
    name: "Two Sum",
    n: 1,
    d: "E",
    f3: 100,
    f30: 100,
    keys: [
      "two-sum"
    ],
    days: [
      1
    ]
  },
  {
    rank: 2,
    slug: "maximum-coins-from-k-consecutive-bags",
    name: "Maximum Coins From K Consecutive Bags",
    n: 3413,
    d: "M",
    f3: 93.1,
    f30: 100,
    keys: [
      "maximum-coins-from-k-consecutive-bags"
    ],
    days: [
      12
    ]
  },
  {
    rank: 3,
    slug: "longest-substring-without-repeating-characters",
    name: "Longest Substring Without Repeating Characters",
    n: 3,
    d: "M",
    f3: 79.8,
    f30: 89.7,
    keys: [
      "longest-substring-without-repeating-characters"
    ],
    days: [
      3
    ]
  },
  {
    rank: 4,
    slug: "trapping-rain-water",
    name: "Trapping Rain Water",
    n: 42,
    d: "H",
    f3: 79.8,
    f30: 79.3,
    keys: [
      "trapping-rain-water"
    ],
    days: [
      25
    ]
  },
  {
    rank: 5,
    slug: "group-anagrams",
    name: "Group Anagrams",
    n: 49,
    d: "M",
    f3: 73.4,
    f30: 72,
    keys: [
      "group-anagrams"
    ],
    days: [
      6
    ]
  },
  {
    rank: 6,
    slug: "merge-intervals",
    name: "Merge Intervals",
    n: 56,
    d: "M",
    f3: 72.4,
    f30: 61.7,
    keys: [
      "merge-intervals"
    ],
    days: [
      17
    ]
  },
  {
    rank: 7,
    slug: "lru-cache",
    name: "LRU Cache",
    n: 146,
    d: "M",
    f3: 72.4,
    f30: 67.4,
    keys: [
      "lru-cache",
      "lru-cache--2",
      "lru-cache--3"
    ],
    days: [
      14,
      21,
      24
    ]
  },
  {
    rank: 8,
    slug: "median-of-two-sorted-arrays",
    name: "Median of Two Sorted Arrays",
    n: 4,
    d: "H",
    f3: 71.5,
    f30: 61.7,
    keys: [
      "median-of-two-sorted-arrays"
    ],
    days: [
      25
    ]
  },
  {
    rank: 9,
    slug: "longest-palindromic-substring",
    name: "Longest Palindromic Substring",
    n: 5,
    d: "M",
    f3: 71.5,
    f30: 54.4,
    keys: [
      "longest-palindromic-substring"
    ],
    days: [
      18
    ]
  },
  {
    rank: 10,
    slug: "container-with-most-water",
    name: "Container With Most Water",
    n: 11,
    d: "M",
    f3: 71.5,
    f30: 67.4,
    keys: [
      "container-with-most-water"
    ],
    days: [
      8
    ]
  },
  {
    rank: 11,
    slug: "best-time-to-buy-and-sell-stock",
    name: "Best Time to Buy and Sell Stock",
    n: 121,
    d: "E",
    f3: 71.5,
    f30: 79.3,
    keys: [
      "best-time-to-buy-and-sell-stock"
    ],
    days: [
      1
    ]
  },
  {
    rank: 12,
    slug: "move-zeroes",
    name: "Move Zeroes",
    n: 283,
    d: "E",
    f3: 71.5,
    f30: 72,
    keys: [
      "move-zeroes"
    ],
    days: [
      2
    ]
  },
  {
    rank: 13,
    slug: "top-k-frequent-elements",
    name: "Top K Frequent Elements",
    n: 347,
    d: "M",
    f3: 71.5,
    f30: 44.3,
    keys: [
      "top-k-frequent-elements"
    ],
    days: [
      6
    ]
  },
  {
    rank: 14,
    slug: "koko-eating-bananas",
    name: "Koko Eating Bananas",
    n: 875,
    d: "M",
    f3: 71.5,
    f30: 54.4,
    keys: [
      "koko-eating-bananas"
    ],
    days: [
      9
    ]
  },
  {
    rank: 15,
    slug: "add-two-numbers",
    name: "Add Two Numbers",
    n: 2,
    d: "M",
    f3: 69.3,
    f30: 67.4,
    keys: [
      "add-two-numbers"
    ],
    days: [
      11
    ]
  },
  {
    rank: 16,
    slug: "longest-common-prefix",
    name: "Longest Common Prefix",
    n: 14,
    d: "E",
    f3: 69.3,
    f30: 61.7,
    keys: [
      "longest-common-prefix"
    ],
    days: [
      1
    ]
  },
  {
    rank: 17,
    slug: "3sum",
    name: "3Sum",
    n: 15,
    d: "M",
    f3: 69.3,
    f30: 54.4,
    keys: [
      "3sum"
    ],
    days: [
      8
    ]
  },
  {
    rank: 18,
    slug: "maximum-subarray",
    name: "Maximum Subarray",
    n: 53,
    d: "M",
    f3: 69.3,
    f30: 54.4,
    keys: [
      "maximum-subarray"
    ],
    days: [
      8
    ]
  },
  {
    rank: 19,
    slug: "number-of-islands",
    name: "Number of Islands",
    n: 200,
    d: "M",
    f3: 69.3,
    f30: 79.3,
    keys: [
      "number-of-islands"
    ],
    days: [
      7
    ]
  },
  {
    rank: 20,
    slug: "subarray-sum-equals-k",
    name: "Subarray Sum Equals K",
    n: 560,
    d: "M",
    f3: 69.3,
    f30: 72,
    keys: [
      "subarray-sum-equals-k"
    ],
    days: [
      8
    ]
  },
  {
    rank: 21,
    slug: "rotting-oranges",
    name: "Rotting Oranges",
    n: 994,
    d: "M",
    f3: 69.3,
    f30: 44.3,
    keys: [
      "rotting-oranges"
    ],
    days: [
      15
    ]
  },
  {
    rank: 22,
    slug: "lowest-common-ancestor-of-a-binary-tree",
    name: "Lowest Common Ancestor of a Binary Tree",
    n: 236,
    d: "M",
    f3: 68.2,
    f30: 75.9,
    keys: [
      "lowest-common-ancestor-of-a-binary-tree"
    ],
    days: [
      21
    ]
  },
  {
    rank: 23,
    slug: "reorganize-string",
    name: "Reorganize String",
    n: 767,
    d: "M",
    f3: 68.2,
    f30: 54.4,
    keys: [
      "reorganize-string"
    ],
    days: [
      6
    ]
  },
  {
    rank: 24,
    slug: "valid-parentheses",
    name: "Valid Parentheses",
    n: 20,
    d: "E",
    f3: 65.7,
    f30: 67.4,
    keys: [
      "valid-parentheses"
    ],
    days: [
      5
    ]
  },
  {
    rank: 25,
    slug: "generate-parentheses",
    name: "Generate Parentheses",
    n: 22,
    d: "M",
    f3: 65.7,
    f30: 72,
    keys: [
      "generate-parentheses"
    ],
    days: [
      4
    ]
  },
  {
    rank: 26,
    slug: "course-schedule",
    name: "Course Schedule",
    n: 207,
    d: "M",
    f3: 64.3,
    f30: null,
    keys: [
      "course-schedule"
    ],
    days: [
      15
    ]
  },
  {
    rank: 27,
    slug: "product-of-array-except-self",
    name: "Product of Array Except Self",
    n: 238,
    d: "M",
    f3: 62.8,
    f30: 61.7,
    keys: [
      "product-of-array-except-self"
    ],
    days: [
      8
    ]
  },
  {
    rank: 28,
    slug: "palindrome-number",
    name: "Palindrome Number",
    n: 9,
    d: "E",
    f3: 61.2,
    f30: 44.3,
    xkey: "x-palindrome-number"
  },
  {
    rank: 29,
    slug: "valid-sudoku",
    name: "Valid Sudoku",
    n: 36,
    d: "M",
    f3: 61.2,
    f30: 75.9,
    keys: [
      "valid-sudoku"
    ],
    days: [
      1
    ]
  },
  {
    rank: 30,
    slug: "longest-consecutive-sequence",
    name: "Longest Consecutive Sequence",
    n: 128,
    d: "M",
    f3: 61.2,
    f30: 54.4,
    keys: [
      "longest-consecutive-sequence"
    ],
    days: [
      6
    ]
  },
  {
    rank: 31,
    slug: "search-in-rotated-sorted-array",
    name: "Search in Rotated Sorted Array",
    n: 33,
    d: "M",
    f3: 59.5,
    f30: 54.4,
    keys: [
      "search-in-rotated-sorted-array"
    ],
    days: [
      9
    ]
  },
  {
    rank: 32,
    slug: "sqrtx",
    name: "Sqrt(x)",
    n: 69,
    d: "E",
    f3: 59.5,
    f30: 54.4,
    keys: [
      "sqrtx"
    ],
    days: [
      3
    ]
  },
  {
    rank: 33,
    slug: "copy-list-with-random-pointer",
    name: "Copy List with Random Pointer",
    n: 138,
    d: "M",
    f3: 59.5,
    f30: 54.4,
    keys: [
      "copy-list-with-random-pointer"
    ],
    days: [
      11
    ]
  },
  {
    rank: 34,
    slug: "majority-element",
    name: "Majority Element",
    n: 169,
    d: "E",
    f3: 59.5,
    f30: null,
    keys: [
      "majority-element"
    ],
    days: [
      1
    ]
  },
  {
    rank: 35,
    slug: "valid-anagram",
    name: "Valid Anagram",
    n: 242,
    d: "E",
    f3: 59.5,
    f30: 61.7,
    keys: [
      "valid-anagram"
    ],
    days: [
      1
    ]
  },
  {
    rank: 36,
    slug: "reverse-integer",
    name: "Reverse Integer",
    n: 7,
    d: "M",
    f3: 59.5,
    f30: 54.4,
    xkey: "x-reverse-integer"
  },
  {
    rank: 37,
    slug: "capacity-to-ship-packages-within-d-days",
    name: "Capacity To Ship Packages Within D Days",
    n: 1011,
    d: "M",
    f3: 59.5,
    f30: 44.3,
    keys: [
      "capacity-to-ship-packages-within-d-days"
    ],
    days: [
      9
    ]
  },
  {
    rank: 38,
    slug: "task-scheduler",
    name: "Task Scheduler",
    n: 621,
    d: "M",
    f3: 59.5,
    f30: 61.7,
    keys: [
      "task-scheduler"
    ],
    days: [
      17
    ]
  },
  {
    rank: 39,
    slug: "merge-k-sorted-lists",
    name: "Merge k Sorted Lists",
    n: 23,
    d: "H",
    f3: 57.7,
    f30: 44.3,
    keys: [
      "merge-k-sorted-lists"
    ],
    days: [
      11
    ]
  },
  {
    rank: 40,
    slug: "remove-duplicates-from-sorted-array",
    name: "Remove Duplicates from Sorted Array",
    n: 26,
    d: "E",
    f3: 57.7,
    f30: 44.3,
    keys: [
      "remove-duplicates-from-sorted-array"
    ],
    days: [
      2
    ]
  },
  {
    rank: 41,
    slug: "fruit-into-baskets",
    name: "Fruit Into Baskets",
    n: 904,
    d: "M",
    f3: 57.7,
    f30: null,
    keys: [
      "fruit-into-baskets"
    ],
    days: [
      12
    ]
  },
  {
    rank: 42,
    slug: "asteroid-collision",
    name: "Asteroid Collision",
    n: 735,
    d: "M",
    f3: 57.7,
    f30: null,
    keys: [
      "asteroid-collision"
    ],
    days: [
      5
    ]
  },
  {
    rank: 43,
    slug: "linked-list-cycle",
    name: "Linked List Cycle",
    n: 141,
    d: "E",
    f3: 57.7,
    f30: 61.7,
    keys: [
      "linked-list-cycle"
    ],
    days: [
      5
    ]
  },
  {
    rank: 44,
    slug: "climbing-stairs",
    name: "Climbing Stairs",
    n: 70,
    d: "E",
    f3: 55.7,
    f30: null,
    keys: [
      "climbing-stairs"
    ],
    days: [
      7
    ]
  },
  {
    rank: 45,
    slug: "sliding-window-maximum",
    name: "Sliding Window Maximum",
    n: 239,
    d: "H",
    f3: 55.7,
    f30: null,
    keys: [
      "sliding-window-maximum"
    ],
    days: [
      20
    ]
  },
  {
    rank: 46,
    slug: "find-median-from-data-stream",
    name: "Find Median from Data Stream",
    n: 295,
    d: "H",
    f3: 55.7,
    f30: 54.4,
    keys: [
      "find-median-from-data-stream"
    ],
    days: [
      14
    ]
  },
  {
    rank: 47,
    slug: "single-element-in-a-sorted-array",
    name: "Single Element in a Sorted Array",
    n: 540,
    d: "M",
    f3: 55.7,
    f30: 54.4,
    keys: [
      "single-element-in-a-sorted-array"
    ],
    days: [
      21
    ]
  },
  {
    rank: 48,
    slug: "max-consecutive-ones-iii",
    name: "Max Consecutive Ones III",
    n: 1004,
    d: "M",
    f3: 55.7,
    f30: 67.4,
    keys: [
      "max-consecutive-ones-iii"
    ],
    days: [
      3
    ]
  },
  {
    rank: 49,
    slug: "next-permutation",
    name: "Next Permutation",
    n: 31,
    d: "M",
    f3: 55.7,
    f30: null,
    keys: [
      "next-permutation"
    ],
    days: [
      8
    ]
  },
  {
    rank: 50,
    slug: "split-array-largest-sum",
    name: "Split Array Largest Sum",
    n: 410,
    d: "H",
    f3: 55.7,
    f30: 61.7,
    keys: [
      "split-array-largest-sum"
    ],
    days: [
      9
    ]
  },
  {
    rank: 51,
    slug: "roman-to-integer",
    name: "Roman to Integer",
    n: 13,
    d: "E",
    f3: 55.7,
    f30: null,
    xkey: "x-roman-to-integer"
  },
  {
    rank: 52,
    slug: "merge-sorted-array",
    name: "Merge Sorted Array",
    n: 88,
    d: "E",
    f3: 55.7,
    f30: null,
    keys: [
      "merge-sorted-array"
    ],
    days: [
      2
    ]
  },
  {
    rank: 53,
    slug: "subsets",
    name: "Subsets",
    n: 78,
    d: "M",
    f3: 53.4,
    f30: null,
    keys: [
      "subsets"
    ],
    days: [
      19
    ]
  },
  {
    rank: 54,
    slug: "house-robber",
    name: "House Robber",
    n: 198,
    d: "M",
    f3: 53.4,
    f30: 67.4,
    keys: [
      "house-robber"
    ],
    days: [
      7
    ]
  },
  {
    rank: 55,
    slug: "concatenation-of-array",
    name: "Concatenation of Array",
    n: 1929,
    d: "E",
    f3: 53.4,
    f30: 54.4,
    xkey: "x-concatenation-of-array"
  },
  {
    rank: 56,
    slug: "minimum-operations-to-make-array-non-decreasing",
    name: "Minimum Operations to Make Array Non Decreasing",
    n: 3914,
    d: "M",
    f3: 53.4,
    f30: null,
    xkey: "x-minimum-operations-to-make-array-non-decreasing",
    contest: true
  },
  {
    rank: 57,
    slug: "binary-tree-maximum-path-sum",
    name: "Binary Tree Maximum Path Sum",
    n: 124,
    d: "H",
    f3: 53.4,
    f30: null,
    keys: [
      "binary-tree-maximum-path-sum"
    ],
    days: [
      13
    ]
  },
  {
    rank: 58,
    slug: "remove-k-digits",
    name: "Remove K Digits",
    n: 402,
    d: "M",
    f3: 53.4,
    f30: 54.4,
    keys: [
      "remove-k-digits"
    ],
    days: [
      10
    ]
  },
  {
    rank: 59,
    slug: "separate-black-and-white-balls",
    name: "Separate Black and White Balls",
    n: 2938,
    d: "M",
    f3: 53.4,
    f30: 54.4,
    keys: [
      "separate-black-and-white-balls"
    ],
    days: [
      23
    ]
  },
  {
    rank: 60,
    slug: "word-ladder",
    name: "Word Ladder",
    n: 127,
    d: "H",
    f3: 50.9,
    f30: null,
    keys: [
      "word-ladder"
    ],
    days: [
      16
    ]
  },
  {
    rank: 61,
    slug: "kth-largest-element-in-an-array",
    name: "Kth Largest Element in an Array",
    n: 215,
    d: "M",
    f3: 50.9,
    f30: null,
    keys: [
      "kth-largest-element-in-an-array"
    ],
    days: [
      14
    ]
  },
  {
    rank: 62,
    slug: "meeting-rooms-ii",
    name: "Meeting Rooms II",
    n: 253,
    d: "M",
    f3: 50.9,
    f30: null,
    keys: [
      "meeting-rooms-ii"
    ],
    days: [
      17
    ]
  },
  {
    rank: 63,
    slug: "daily-temperatures",
    name: "Daily Temperatures",
    n: 739,
    d: "M",
    f3: 50.9,
    f30: null,
    keys: [
      "daily-temperatures"
    ],
    days: [
      10
    ]
  },
  {
    rank: 64,
    slug: "minimum-window-substring",
    name: "Minimum Window Substring",
    n: 76,
    d: "H",
    f3: 50.9,
    f30: null,
    keys: [
      "minimum-window-substring",
      "minimum-window-substring--2"
    ],
    days: [
      12,
      26
    ]
  },
  {
    rank: 65,
    slug: "find-first-and-last-position-of-element-in-sorted-array",
    name: "Find First and Last Position of Element in Sorted Array",
    n: 34,
    d: "M",
    f3: 50.9,
    f30: 44.3,
    keys: [
      "find-first-and-last-position-of-element-in-sorted-array"
    ],
    days: [
      3
    ]
  },
  {
    rank: 66,
    slug: "find-the-index-of-the-first-occurrence-in-a-string",
    name: "Find the Index of the First Occurrence in a String",
    n: 28,
    d: "E",
    f3: 50.9,
    f30: null,
    xkey: "x-find-the-index-of-the-first-occurrence-in-a-string"
  },
  {
    rank: 67,
    slug: "longest-valid-parentheses",
    name: "Longest Valid Parentheses",
    n: 32,
    d: "H",
    f3: 50.9,
    f30: 67.4,
    keys: [
      "longest-valid-parentheses"
    ],
    days: [
      10
    ]
  },
  {
    rank: 68,
    slug: "interleaving-string",
    name: "Interleaving String",
    n: 97,
    d: "M",
    f3: 50.9,
    f30: 54.4,
    keys: [
      "interleaving-string"
    ],
    days: [
      18
    ]
  },
  {
    rank: 69,
    slug: "binary-search",
    name: "Binary Search",
    n: 704,
    d: "E",
    f3: 50.9,
    f30: 67.4,
    keys: [
      "binary-search"
    ],
    days: [
      3
    ]
  },
  {
    rank: 70,
    slug: "maximum-average-subarray-i",
    name: "Maximum Average Subarray I",
    n: 643,
    d: "E",
    f3: 50.9,
    f30: null,
    keys: [
      "maximum-average-subarray-i"
    ],
    days: [
      3
    ]
  },
  {
    rank: 71,
    slug: "4sum",
    name: "4Sum",
    n: 18,
    d: "M",
    f3: 48.1,
    f30: 44.3,
    keys: [
      "4sum"
    ],
    days: [
      22
    ]
  },
  {
    rank: 72,
    slug: "merge-two-sorted-lists",
    name: "Merge Two Sorted Lists",
    n: 21,
    d: "E",
    f3: 48.1,
    f30: 44.3,
    keys: [
      "merge-two-sorted-lists"
    ],
    days: [
      5
    ]
  },
  {
    rank: 73,
    slug: "rotate-image",
    name: "Rotate Image",
    n: 48,
    d: "M",
    f3: 48.1,
    f30: null,
    keys: [
      "rotate-image"
    ],
    days: [
      20
    ]
  },
  {
    rank: 74,
    slug: "pascals-triangle",
    name: "Pascal's Triangle",
    n: 118,
    d: "E",
    f3: 48.1,
    f30: null,
    keys: [
      "pascals-triangle"
    ],
    days: [
      7
    ]
  },
  {
    rank: 75,
    slug: "next-greater-element-ii",
    name: "Next Greater Element II",
    n: 503,
    d: "M",
    f3: 48.1,
    f30: null,
    keys: [
      "next-greater-element-ii"
    ],
    days: [
      22
    ]
  },
  {
    rank: 76,
    slug: "contains-duplicate",
    name: "Contains Duplicate",
    n: 217,
    d: "E",
    f3: 48.1,
    f30: null,
    keys: [
      "contains-duplicate"
    ],
    days: [
      1
    ]
  },
  {
    rank: 77,
    slug: "search-insert-position",
    name: "Search Insert Position",
    n: 35,
    d: "E",
    f3: 48.1,
    f30: null,
    keys: [
      "search-insert-position"
    ],
    days: [
      3
    ]
  },
  {
    rank: 78,
    slug: "next-greater-element-i",
    name: "Next Greater Element I",
    n: 496,
    d: "E",
    f3: 48.1,
    f30: null,
    keys: [
      "next-greater-element-i"
    ],
    days: [
      22
    ]
  },
  {
    rank: 79,
    slug: "search-a-2d-matrix-ii",
    name: "Search a 2D Matrix II",
    n: 240,
    d: "M",
    f3: 48.1,
    f30: 44.3,
    keys: [
      "search-a-2d-matrix-ii"
    ],
    days: [
      3
    ]
  },
  {
    rank: 80,
    slug: "valid-palindrome",
    name: "Valid Palindrome",
    n: 125,
    d: "E",
    f3: 48.1,
    f30: null,
    keys: [
      "valid-palindrome"
    ],
    days: [
      2
    ]
  },
  {
    rank: 81,
    slug: "coin-change",
    name: "Coin Change",
    n: 322,
    d: "M",
    f3: 48.1,
    f30: 61.7,
    keys: [
      "coin-change"
    ],
    days: [
      18
    ]
  },
  {
    rank: 82,
    slug: "course-schedule-ii",
    name: "Course Schedule II",
    n: 210,
    d: "M",
    f3: 48.1,
    f30: 54.4,
    keys: [
      "course-schedule-ii"
    ],
    days: [
      15
    ]
  },
  {
    rank: 83,
    slug: "find-minimum-in-rotated-sorted-array",
    name: "Find Minimum in Rotated Sorted Array",
    n: 153,
    d: "M",
    f3: 48.1,
    f30: null,
    keys: [
      "find-minimum-in-rotated-sorted-array"
    ],
    days: [
      9
    ]
  },
  {
    rank: 84,
    slug: "range-sum-query-immutable",
    name: "Range Sum Query - Immutable",
    n: 303,
    d: "E",
    f3: 48.1,
    f30: 44.3,
    xkey: "x-range-sum-query-immutable"
  },
  {
    rank: 85,
    slug: "maximum-bitwise-and-after-increment-operations",
    name: "Maximum Bitwise AND After Increment Operations",
    n: 3806,
    d: "H",
    f3: 48.1,
    f30: 75.9,
    xkey: "x-maximum-bitwise-and-after-increment-operations",
    contest: true
  },
  {
    rank: 86,
    slug: "maximum-nesting-depth-of-two-valid-parentheses-strings",
    name: "Maximum Nesting Depth of Two Valid Parentheses Strings",
    n: 1111,
    d: "M",
    f3: 48.1,
    f30: 61.7,
    xkey: "x-maximum-nesting-depth-of-two-valid-parentheses-strings"
  },
  {
    rank: 87,
    slug: "letter-combinations-of-a-phone-number",
    name: "Letter Combinations of a Phone Number",
    n: 17,
    d: "M",
    f3: 44.9,
    f30: null,
    keys: [
      "letter-combinations-of-a-phone-number"
    ],
    days: [
      19
    ]
  },
  {
    rank: 88,
    slug: "largest-rectangle-in-histogram",
    name: "Largest Rectangle in Histogram",
    n: 84,
    d: "H",
    f3: 44.9,
    f30: 44.3,
    keys: [
      "largest-rectangle-in-histogram",
      "largest-rectangle-in-histogram--2"
    ],
    days: [
      10,
      26
    ]
  },
  {
    rank: 89,
    slug: "single-number",
    name: "Single Number",
    n: 136,
    d: "E",
    f3: 44.9,
    f30: 44.3,
    keys: [
      "single-number"
    ],
    days: [
      27
    ]
  },
  {
    rank: 90,
    slug: "find-the-duplicate-number",
    name: "Find the Duplicate Number",
    n: 287,
    d: "M",
    f3: 44.9,
    f30: null,
    keys: [
      "find-the-duplicate-number"
    ],
    days: [
      11
    ]
  },
  {
    rank: 91,
    slug: "n-queens",
    name: "N-Queens",
    n: 51,
    d: "H",
    f3: 44.9,
    f30: 44.3,
    keys: [
      "n-queens"
    ],
    days: [
      26
    ]
  },
  {
    rank: 92,
    slug: "permutations",
    name: "Permutations",
    n: 46,
    d: "M",
    f3: 44.9,
    f30: 44.3,
    keys: [
      "permutations"
    ],
    days: [
      19
    ]
  },
  {
    rank: 93,
    slug: "word-break",
    name: "Word Break",
    n: 139,
    d: "M",
    f3: 44.9,
    f30: 44.3,
    keys: [
      "word-break"
    ],
    days: [
      18
    ]
  },
  {
    rank: 94,
    slug: "integer-to-roman",
    name: "Integer to Roman",
    n: 12,
    d: "M",
    f3: 44.9,
    f30: 44.3,
    xkey: "x-integer-to-roman"
  },
  {
    rank: 95,
    slug: "validate-binary-search-tree",
    name: "Validate Binary Search Tree",
    n: 98,
    d: "M",
    f3: 44.9,
    f30: null,
    keys: [
      "validate-binary-search-tree"
    ],
    days: [
      13
    ]
  },
  {
    rank: 96,
    slug: "string-to-integer-atoi",
    name: "String to Integer (atoi)",
    n: 8,
    d: "M",
    f3: 44.9,
    f30: 44.3,
    keys: [
      "string-to-integer-atoi"
    ],
    days: [
      27
    ]
  },
  {
    rank: 97,
    slug: "evaluate-division",
    name: "Evaluate Division",
    n: 399,
    d: "M",
    f3: 44.9,
    f30: 44.3,
    keys: [
      "evaluate-division"
    ],
    days: [
      15
    ]
  },
  {
    rank: 98,
    slug: "reverse-nodes-in-k-group",
    name: "Reverse Nodes in k-Group",
    n: 25,
    d: "H",
    f3: 44.9,
    f30: null,
    keys: [
      "reverse-nodes-in-k-group"
    ],
    days: [
      23
    ]
  },
  {
    rank: 99,
    slug: "two-sum-ii-input-array-is-sorted",
    name: "Two Sum II - Input Array Is Sorted",
    n: 167,
    d: "M",
    f3: 44.9,
    f30: null,
    keys: [
      "two-sum-ii-input-array-is-sorted"
    ],
    days: [
      2
    ]
  },
  {
    rank: 100,
    slug: "k-closest-points-to-origin",
    name: "K Closest Points to Origin",
    n: 973,
    d: "M",
    f3: 44.9,
    f30: null,
    keys: [
      "k-closest-points-to-origin"
    ],
    days: [
      23
    ]
  },
  {
    rank: 101,
    slug: "maximum-white-tiles-covered-by-a-carpet",
    name: "Maximum White Tiles Covered by a Carpet",
    n: 2271,
    d: "M",
    f3: 44.9,
    f30: 44.3,
    keys: [
      "maximum-white-tiles-covered-by-a-carpet"
    ],
    days: [
      24
    ]
  },
  {
    rank: 102,
    slug: "divide-two-integers",
    name: "Divide Two Integers",
    n: 29,
    d: "M",
    f3: 44.9,
    f30: 54.4,
    keys: [
      "divide-two-integers"
    ],
    days: [
      27
    ]
  },
  {
    rank: 103,
    slug: "contiguous-array",
    name: "Contiguous Array",
    n: 525,
    d: "M",
    f3: 44.9,
    f30: 44.3,
    keys: [
      "contiguous-array"
    ],
    days: [
      8
    ]
  },
  {
    rank: 104,
    slug: "insert-delete-getrandom-o1",
    name: "Insert Delete GetRandom O(1)",
    n: 380,
    d: "M",
    f3: 44.9,
    f30: null,
    keys: [
      "insert-delete-getrandom-o1"
    ],
    days: [
      14
    ]
  },
  {
    rank: 105,
    slug: "candy",
    name: "Candy",
    n: 135,
    d: "H",
    f3: 44.9,
    f30: null,
    keys: [
      "candy"
    ],
    days: [
      17
    ]
  },
  {
    rank: 106,
    slug: "length-of-last-word",
    name: "Length of Last Word",
    n: 58,
    d: "E",
    f3: 44.9,
    f30: 54.4,
    xkey: "x-length-of-last-word"
  },
  {
    rank: 107,
    slug: "lexicographically-smallest-permutation-greater-than-target",
    name: "Lexicographically Smallest Permutation Greater Than Target",
    n: 3720,
    d: "M",
    f3: 44.9,
    f30: null,
    xkey: "x-lexicographically-smallest-permutation-greater-than-target",
    contest: true
  },
  {
    rank: 108,
    slug: "jump-game-ii",
    name: "Jump Game II",
    n: 45,
    d: "M",
    f3: 41,
    f30: null,
    keys: [
      "jump-game-ii"
    ],
    days: [
      17
    ]
  },
  {
    rank: 109,
    slug: "spiral-matrix",
    name: "Spiral Matrix",
    n: 54,
    d: "M",
    f3: 41,
    f30: 44.3,
    keys: [
      "spiral-matrix"
    ],
    days: [
      20
    ]
  },
  {
    rank: 110,
    slug: "zigzag-conversion",
    name: "Zigzag Conversion",
    n: 6,
    d: "M",
    f3: 41,
    f30: null,
    xkey: "x-zigzag-conversion"
  },
  {
    rank: 111,
    slug: "odd-even-linked-list",
    name: "Odd Even Linked List",
    n: 328,
    d: "M",
    f3: 41,
    f30: null,
    keys: [
      "odd-even-linked-list"
    ],
    days: [
      5
    ]
  },
  {
    rank: 112,
    slug: "min-stack",
    name: "Min Stack",
    n: 155,
    d: "M",
    f3: 41,
    f30: null,
    keys: [
      "min-stack"
    ],
    days: [
      10
    ]
  },
  {
    rank: 113,
    slug: "largest-number",
    name: "Largest Number",
    n: 179,
    d: "M",
    f3: 41,
    f30: null,
    keys: [
      "largest-number"
    ],
    days: [
      23
    ]
  },
  {
    rank: 114,
    slug: "remove-element",
    name: "Remove Element",
    n: 27,
    d: "E",
    f3: 41,
    f30: null,
    xkey: "x-remove-element"
  },
  {
    rank: 115,
    slug: "permutation-in-string",
    name: "Permutation in String",
    n: 567,
    d: "M",
    f3: 41,
    f30: null,
    keys: [
      "permutation-in-string"
    ],
    days: [
      12
    ]
  },
  {
    rank: 116,
    slug: "reverse-string",
    name: "Reverse String",
    n: 344,
    d: "E",
    f3: 41,
    f30: 44.3,
    xkey: "x-reverse-string"
  },
  {
    rank: 117,
    slug: "reorder-list",
    name: "Reorder List",
    n: 143,
    d: "M",
    f3: 41,
    f30: null,
    keys: [
      "reorder-list"
    ],
    days: [
      11
    ]
  },
  {
    rank: 118,
    slug: "best-time-to-buy-and-sell-stock-ii",
    name: "Best Time to Buy and Sell Stock II",
    n: 122,
    d: "M",
    f3: 41,
    f30: 54.4,
    keys: [
      "best-time-to-buy-and-sell-stock-ii"
    ],
    days: [
      7
    ]
  },
  {
    rank: 119,
    slug: "valid-palindrome-ii",
    name: "Valid Palindrome II",
    n: 680,
    d: "E",
    f3: 41,
    f30: null,
    xkey: "x-valid-palindrome-ii"
  },
  {
    rank: 120,
    slug: "reverse-linked-list",
    name: "Reverse Linked List",
    n: 206,
    d: "E",
    f3: 41,
    f30: null,
    keys: [
      "reverse-linked-list"
    ],
    days: [
      5
    ]
  }
];

// src/data/amazon/lp.json
var lp_default = [
  {
    id: "lp-deadline",
    q: "A hard deadline, including one where requirements changed: the result, your manager\u2019s feedback, what you changed",
    s: "A real release or CI crunch at Parallel Wireless (your example)",
    p: [
      "Deliver Results",
      "Ownership"
    ],
    src: [
      "lc7724048",
      "lc8542365",
      "roundz"
    ],
    note: "Asked by two interviewers in one loop"
  },
  {
    id: "lp-missed",
    q: "A missed deadline: how you told stakeholders and what you would do differently",
    s: "Your example",
    p: [
      "Earn Trust",
      "Ownership"
    ],
    src: [
      "lc6393977",
      "lc7724048",
      "lc6738470"
    ],
    note: ""
  },
  {
    id: "lp-beyond",
    q: "Going beyond your role, or taking on something significant outside it",
    s: "The RAG triage service or TC Executor, if it started as your initiative; or debugging flaky test infrastructure",
    p: [
      "Ownership"
    ],
    src: [
      "lc6393977",
      "lc7035289",
      "roundz"
    ],
    note: ""
  },
  {
    id: "lp-challenge",
    q: "Your most challenging project, or something hard you built",
    s: "The EventLogging producer-consumer race, where a fast reader outran a slow writer and dropped data",
    p: [
      "Dive Deep",
      "Insist on the Highest Standards"
    ],
    src: [
      "lc6393977",
      "lc7035289"
    ],
    note: ""
  },
  {
    id: "lp-divedeep",
    q: "Diving deep into a problem (expect many follow-ups)",
    s: "Tracing flaky runs to silent SCP/SSH failures and cron race conditions",
    p: [
      "Dive Deep"
    ],
    src: [
      "lc7724048",
      "lc8014509",
      "lc6393977",
      "lc6738470"
    ],
    note: ""
  },
  {
    id: "lp-convince",
    q: "Convincing someone of your approach, or persuading a colleague who disagreed",
    s: "Getting QA and dev teams to adopt TC Executor",
    p: [
      "Earn Trust",
      "Have Backbone; Disagree and Commit"
    ],
    src: [
      "lc7724048",
      "lc8014509",
      "lc6738470"
    ],
    note: ""
  },
  {
    id: "lp-conflict",
    q: "A conflict, or disagreeing with a team decision, and how you resolved it",
    s: "Reviewing PRs as maintainer for teams in Pune, Bengaluru and Israel",
    p: [
      "Have Backbone; Disagree and Commit"
    ],
    src: [
      "roundz"
    ],
    note: ""
  },
  {
    id: "lp-manager",
    q: "Disagreeing with your manager",
    s: "Your example",
    p: [
      "Have Backbone; Disagree and Commit"
    ],
    src: [
      "roundz"
    ],
    note: ""
  },
  {
    id: "lp-feedback",
    q: "Critical feedback from your manager, and what changed afterwards",
    s: "Your example",
    p: [
      "Learn and Be Curious",
      "Earn Trust"
    ],
    src: [
      "lc6393977",
      "lc6738470",
      "lc8542365"
    ],
    note: ""
  },
  {
    id: "lp-right",
    q: "How you knew your approach would actually work (data, tests, metrics)",
    s: "The RAG service\u2019s 20%+ debuggability gain, or CI failure-rate data",
    p: [
      "Are Right, A Lot",
      "Dive Deep"
    ],
    src: [
      "lc6393977",
      "lc8542365"
    ],
    note: "A Bar Raiser asked: \u201CHow did you know multithreading would solve it?\u201D"
  },
  {
    id: "lp-stuck",
    q: "When you were stuck: how you decided what to do next",
    s: "Your example",
    p: [
      "Bias for Action",
      "Dive Deep"
    ],
    src: [
      "lc6393977"
    ],
    note: ""
  },
  {
    id: "lp-data",
    q: "A data-driven or intuition-based decision",
    s: "CRV\u2019s daily coverage reports driving new tests for low-coverage modules",
    p: [
      "Are Right, A Lot",
      "Dive Deep"
    ],
    src: [],
    note: ""
  },
  {
    id: "lp-simplify",
    q: "Simplifying a process",
    s: "Turning a recurring two-PR data-model change into a single-file edit",
    p: [
      "Invent and Simplify"
    ],
    src: [],
    note: ""
  },
  {
    id: "lp-ownership",
    q: "Owning something end to end and delivering",
    s: "Taking Core-Stacks CI from unstable to a very low failure rate (Star Award)",
    p: [
      "Ownership",
      "Deliver Results"
    ],
    src: [
      "lc8542365",
      "lc6738470"
    ],
    note: ""
  },
  {
    id: "lp-customer",
    q: "Customer obsession",
    s: "The RAG triage service giving engineers same-day bug closure",
    p: [
      "Customer Obsession"
    ],
    src: [],
    note: ""
  },
  {
    id: "lp-helping",
    q: "Helping a teammate, or handing over responsibilities",
    s: "Your example",
    p: [
      "Ownership",
      "Earn Trust"
    ],
    src: [
      "lc6738470",
      "lc6393977"
    ],
    note: ""
  },
  {
    id: "lp-mentor",
    q: "Mentoring someone",
    s: "Your example (a new joiner or intern you guided through CI or code review)",
    p: [
      "Hire and Develop the Best"
    ],
    src: [
      "roundz"
    ],
    note: ""
  },
  {
    id: "lp-failure",
    q: "A failure or a blunder, and what you learned",
    s: "Your example",
    p: [
      "Learn and Be Curious"
    ],
    src: [
      "gfg2022",
      "roundz"
    ],
    note: ""
  },
  {
    id: "lp-sme",
    q: "Becoming the expert on something so you could build a feature you needed",
    s: "Learning embeddings, vector databases and RAG to build the triage service",
    p: [
      "Learn and Be Curious",
      "Dive Deep"
    ],
    src: [
      "lc6738470"
    ],
    note: ""
  },
  {
    id: "lp-frugal",
    q: "Innovation and frugality in your GenAI project",
    s: "TC Executor or the RAG service: what you built with the tools and infrastructure you already had",
    p: [
      "Invent and Simplify",
      "Frugality"
    ],
    src: [
      "lc7981646"
    ],
    note: ""
  },
  {
    id: "lp-redo",
    q: "A feature you built in a week or two that later had to be redone",
    s: "Your example",
    p: [
      "Insist on the Highest Standards",
      "Bias for Action"
    ],
    src: [
      "lc6738470"
    ],
    note: ""
  },
  {
    id: "lp-ambiguity",
    q: "Handling ambiguity: a vague, one-line requirement",
    s: "Your example (TC Executor\u2019s early scope, if it fits)",
    p: [
      "Bias for Action",
      "Ownership"
    ],
    src: [
      "roundz"
    ],
    note: ""
  },
  {
    id: "lp-weakness",
    q: "Something you are not good at, how you are improving it, and how you learn a new technology",
    s: "Your example, plus how you picked up LLM and RAG tooling",
    p: [
      "Learn and Be Curious"
    ],
    src: [
      "lc7035289",
      "lc6393977"
    ],
    note: ""
  },
  {
    id: "lp-why",
    q: "Why Amazon, and why leave your current job?",
    s: "Your own answer, tied to the FinOps FP&amp;A team",
    p: [],
    src: [
      "gfg2022"
    ],
    note: ""
  }
];

// src/data/amazon/resume.json
var resume_default = [
  {
    id: "rd-rag",
    t: "RAG failure-triage service",
    q: "How logs and docs are chunked and embedded; which vector database and why; how a failure is labelled infra or product defect; how you measured \u201C20%+ better debuggability\u201D; what happens when it is wrong."
  },
  {
    id: "rd-tcx",
    t: "TC Executor",
    q: "How generated Pytest cases are checked before they run; prompt design; handling wrong or made-up tests; how runs are scheduled on private, develop and release branches (useful for the \u201Cschedule processes\u201D design question)."
  },
  {
    id: "rd-config",
    t: "Config automation",
    q: "How the two-PR data-model change became a one-file edit; what gets generated; how the REST API publish is validated and rolled back."
  },
  {
    id: "rd-ci",
    t: "Core-Stacks Jenkins CI",
    q: "What made it unstable; what you changed; how you measured the failure rate; how the Groovy pipeline is structured."
  },
  {
    id: "rd-eventlog",
    t: "EventLogging race fix",
    q: "Why the fast reader dropped data; the fix and why you chose it; how you proved it worked; the Coverity and Clang findings. A 2026 Bar Raiser asked: \u201CHow did you know multithreading would solve it?\u201D"
  },
  {
    id: "rd-flaky",
    t: "Flaky test infrastructure",
    q: "How you traced silent SCP/SSH failures and cron race conditions."
  },
  {
    id: "rd-crv",
    t: "CRV",
    q: "Django REST + React architecture, SSO, data model, coverage alerts, Docker setup."
  },
  {
    id: "rd-k8s",
    t: "Kubernetes KPI pod and ELK pipelines",
    q: "Log volume, how KPI failures are detected, the upload to the SMO cloud."
  },
  {
    id: "rd-voice",
    t: "AI Voice Caller",
    q: "Multi-tenant isolation; the streaming STT \u2192 LLM \u2192 TTS latency budget; how tenant documents feed the RAG knowledge base."
  },
  {
    id: "rd-realestate",
    t: "Real Estate Listing Portal",
    q: "The 48-table PostgreSQL schema, scoped RBAC, Redis workers, and how WhatsApp messages become leads."
  },
  {
    id: "rd-vision",
    t: "Real Vision AI",
    q: "Why YOLOv8; latency on edge NPU/GPU; handling many camera feeds; how the LLM search over recorded events works."
  },
  {
    id: "rd-systems",
    t: "Systems projects",
    q: "Virtual File System internals (incore inode table, file table, UAREA) and your Java projects."
  },
  {
    id: "rd-skills",
    t: "Skills your resume claims",
    q: "2-minute answers on Java collections and multithreading, JVM memory and GC, OS processes, threads and deadlocks, SQL joins and indexes, REST, Docker and Kubernetes basics."
  }
];

// src/data/amazon/genai.json
var genai_default = [
  {
    id: "ga-workflow",
    q: "How do you use GenAI in your daily work?",
    s: "",
    src: [
      "lc8546875",
      "tuf",
      "lc7621408",
      "rd1"
    ]
  },
  {
    id: "ga-best",
    q: "How do you make the best use of LLMs?",
    s: "",
    src: [
      "lc7724048"
    ]
  },
  {
    id: "ga-usecases",
    q: "Which GenAI use cases did you find in your projects?",
    s: "",
    src: [
      "rd1"
    ]
  },
  {
    id: "ga-verify",
    q: "How do you check GenAI output, and AI-written code, before you trust it?",
    s: "",
    src: [
      "lc7724048",
      "lc8014509",
      "rd1"
    ]
  },
  {
    id: "ga-models",
    q: "Which models do you prefer, and why?",
    s: "",
    src: [
      "rd1"
    ]
  },
  {
    id: "ga-tasks",
    q: "How do you decide which tasks to give to GenAI?",
    s: "",
    src: [
      "rd1"
    ]
  },
  {
    id: "ga-measure",
    q: "How do you measure a model\u2019s performance?",
    s: "",
    src: [
      "rd1"
    ]
  },
  {
    id: "ga-agents",
    q: "Tell me about agents and AI workflows you have built.",
    s: "TC Executor and the RAG triage service",
    src: [
      "lc8542365",
      "rd1"
    ]
  },
  {
    id: "ga-tips",
    q: "What are your tips for using LLMs efficiently?",
    s: "",
    src: [
      "lc7724048",
      "rd1"
    ]
  },
  {
    id: "ga-incident",
    q: "Scenario: a production incident must be fixed within one hour, and you may use AI tools. Walk through triage, logs and monitoring, what you ask the AI, and how you avoid relying on it too much.",
    s: "Your RAG failure-triage service is a strong example here",
    src: [
      "lc8029194"
    ]
  },
  {
    id: "ga-arch",
    q: "Walk through your GenAI project\u2019s architecture in 30 minutes, including where it shows Invent and Simplify and Frugality.",
    s: "TC Executor or the RAG service",
    src: [
      "lc7981646"
    ]
  },
  {
    id: "ga-br",
    q: "Bar Raiser rehearsal: a friend grills you for 45 minutes on one project: why this approach, the alternatives, how you knew it worked, the critical feedback, what changed.",
    s: "Expect 3\u20135 LP questions with follow-ups on your exact contribution, metrics and trade-offs",
    src: [
      "lc8542365",
      "lc7724048",
      "lc6393977"
    ]
  }
];

// src/data/amazon/dayof.json
var dayof_default = [
  {
    id: "do-room",
    q: "Quiet room, stable internet, laptop charged, camera and mic tested"
  },
  {
    id: "do-paper",
    q: "Pen and paper for dry runs, and water"
  },
  {
    id: "do-early",
    q: "Join 5 minutes early"
  },
  {
    id: "do-steps",
    q: "For every problem: clarify \u2192 brute force \u2192 optimal \u2192 code \u2192 dry run \u2192 complexity"
  },
  {
    id: "do-aloud",
    q: "Think out loud, unless the interviewer asks you to finish the code first"
  },
  {
    id: "do-sleep",
    q: "Seven hours of sleep the night before"
  },
  {
    id: "do-questions",
    q: "Two questions ready to ask each interviewer"
  }
];

// src/data/amazon/coverage.json
var coverage_default = [
  {
    id: "cov-bigo",
    t: "Complexity analysis (Big-O, space)",
    go: [
      1
    ]
  },
  {
    id: "cov-arrays",
    t: "Arrays, hashing, two pointers",
    go: [
      1,
      2,
      8
    ]
  },
  {
    id: "cov-prefix",
    t: "Prefix sums and Kadane",
    go: [
      2,
      8,
      22
    ]
  },
  {
    id: "cov-bsearch",
    t: "Binary search and binary search on the answer",
    go: [
      3,
      9,
      21,
      25
    ]
  },
  {
    id: "cov-window",
    t: "Sliding window",
    go: [
      3,
      12,
      22
    ]
  },
  {
    id: "cov-stack",
    t: "Stacks, monotonic stack, string parsing",
    go: [
      5,
      10,
      20,
      22
    ]
  },
  {
    id: "cov-lists",
    t: "Linked lists",
    go: [
      5,
      11,
      23
    ]
  },
  {
    id: "cov-trees",
    t: "Recursion and binary trees",
    go: [
      4,
      13,
      20,
      21
    ]
  },
  {
    id: "cov-bst",
    t: "BST, heaps and hashing",
    go: [
      6,
      14,
      24
    ]
  },
  {
    id: "cov-trie",
    t: "Trie and LRU/LFU design",
    go: [
      14,
      21,
      24
    ]
  },
  {
    id: "cov-matrix",
    t: "Matrix problems",
    go: [
      1,
      3,
      20
    ]
  },
  {
    id: "cov-graph1",
    t: "Graphs: BFS, DFS, topological sort",
    go: [
      7,
      15,
      20
    ]
  },
  {
    id: "cov-graph2",
    t: "Graphs: Dijkstra, union-find, minimum spanning tree",
    go: [
      16
    ]
  },
  {
    id: "cov-greedy",
    t: "Greedy and intervals",
    go: [
      7,
      17,
      23
    ]
  },
  {
    id: "cov-dp1",
    t: "DP: 1-D and knapsack",
    go: [
      7,
      18,
      21,
      23
    ]
  },
  {
    id: "cov-dp2",
    t: "DP: 2-D and state machine",
    go: [
      19,
      23
    ]
  },
  {
    id: "cov-backtrack",
    t: "Backtracking",
    go: [
      4,
      14,
      19,
      26
    ]
  },
  {
    id: "cov-bits",
    t: "Bit manipulation and math",
    go: [
      27
    ]
  },
  {
    id: "cov-lld",
    t: "Low-level design and OOP",
    go: [
      24,
      26
    ]
  },
  {
    id: "cov-asked",
    t: "Previously asked Amazon questions",
    go: [
      20,
      21,
      22,
      23,
      24
    ]
  },
  {
    id: "cov-freq",
    t: "Amazon\u2019s most frequent problems",
    go: [
      "freq"
    ]
  },
  {
    id: "cov-mocks",
    t: "Mock interviews",
    go: [
      4,
      11,
      17,
      18,
      24,
      25
    ]
  },
  {
    id: "cov-lp",
    t: "Leadership Principles story bank",
    go: [
      "stories"
    ]
  },
  {
    id: "cov-resume",
    t: "Resume deep dive",
    go: [
      9,
      14,
      16,
      18,
      25
    ]
  },
  {
    id: "cov-genai",
    t: "GenAI questions",
    go: [
      17,
      19,
      25
    ]
  }
];

// src/data/amazon/index.ts
var AMAZON_PHASES = plan_default.phases;
var AMAZON_DAYS = plan_default.days;
var AMAZON_FREQ = freq_default;
var AMAZON_LP = lp_default;
var AMAZON_RESUME = resume_default;
var AMAZON_GENAI = genai_default;
var AMAZON_DAYOF = dayof_default;
var AMAZON_COVERAGE = coverage_default;
var lcUrl = (slug) => `https://leetcode.com/problems/${slug}/`;
var ENTITIES = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };
function plainText(html) {
  return html.replace(/<\/?b>/g, "").replace(/&(amp|lt|gt|quot|#39);/g, (m) => ENTITIES[m] ?? m);
}

// src/engine/amazon.ts
var LC_MINUTES = { E: 20, M: 40, H: 60 };
var TASK_MINUTES = {
  Learn: 45,
  LP: 30,
  Notes: 30,
  Review: 60,
  Mock: 60,
  Resume: 45,
  GenAI: 40,
  LLD: 60,
  Problem: 40,
  Ladder: 60,
  Rest: 0
};
var P0_TASKS = /* @__PURE__ */ new Set(["LP", "Mock", "Resume", "GenAI", "LLD", "Review", "Ladder", "Problem", "Rest"]);
var nextTier = (t2) => t2 === "P0" ? "P1" : t2 === "P1" ? "P2" : "P3";
function tierFor(raw, day, phase, slot) {
  if (day === 28) return "P0";
  if (raw.t === "task") {
    if (raw.a === 1 || P0_TASKS.has(raw.k)) return "P0";
    return "P1";
  }
  const f3 = raw.f3 ?? 0;
  let tier;
  if (raw.a === 1) tier = "P0";
  else if (f3 >= 60) tier = "P1";
  else if (phase === 2 && slot === "core" && f3 >= 40) tier = "P1";
  else if (raw.a === 2) tier = "P2";
  else if (slot === "core") tier = "P2";
  else if (f3 >= 50) tier = "P2";
  else tier = "P3";
  if (raw.prem && raw.a !== 1) tier = nextTier(tier);
  return tier;
}
function flatten() {
  const out = [];
  for (const d of AMAZON_DAYS) {
    const phase = d.phase ?? 1;
    const push = (raw, slot, index) => {
      const base = {
        key: raw.key,
        day: d.n,
        phase,
        slot,
        index,
        asked: raw.a === 1 ? 1 : raw.a === 2 ? 2 : 0,
        src: (raw.src ?? []).filter((s) => s !== "freq"),
        tier: tierFor(raw, d.n, phase, slot),
        topic: d.title
      };
      if (raw.t === "lc") {
        out.push({
          ...base,
          type: "lc",
          title: raw.name,
          rich: raw.name,
          kind: "Problem",
          slug: raw.slug,
          n: raw.n,
          d: raw.d,
          f3: raw.f3,
          f30: raw.f30,
          prem: Boolean(raw.prem),
          note: raw.note,
          minutes: LC_MINUTES[raw.d],
          repeat: /--\d$/.test(raw.key)
        });
      } else {
        out.push({
          ...base,
          type: "task",
          title: plainText(raw.text),
          rich: raw.text,
          kind: raw.k,
          prem: false,
          minutes: TASK_MINUTES[raw.k] ?? 45,
          repeat: false
        });
      }
    };
    d.items.forEach((raw, i) => push(raw, "core", i));
    d.night.forEach((raw, i) => push(raw, "night", i));
  }
  return out;
}
var AMAZON_ITEMS = flatten();
var BY_KEY = new Map(AMAZON_ITEMS.map((i) => [i.key, i]));
function amazonItem(key) {
  return BY_KEY.get(key);
}
var AMAZON_PROBLEM_SLUGS = [
  ...new Set(AMAZON_ITEMS.filter((i) => i.type === "lc" && i.slug).map((i) => i.slug))
];
var AMAZON_ASKED_SLUGS = [
  ...new Set(AMAZON_ITEMS.filter((i) => i.type === "lc" && i.asked === 1 && i.slug).map((i) => i.slug))
];
function solidDays(solidTopics) {
  const days = /* @__PURE__ */ new Set();
  for (const id of solidTopics) {
    const topic = AMAZON_COVERAGE.find((t2) => t2.id === id);
    for (const go of topic?.go ?? []) if (typeof go === "number" && go <= 7) days.add(go);
  }
  return days;
}
function effectiveTier(item, solid) {
  if (item.phase === 1 && item.asked === 0 && solid.has(item.day)) return "P3";
  return item.tier;
}
function nextRevisit(outcome, asked, from, revisits) {
  if (outcome === "hint") return addDays(from, 3);
  if (outcome === "reviewed") return addDays(from, 2);
  if (asked && revisits < 2) return addDays(from, 7);
  return void 0;
}
function logAmazonItem(draft, key, input, today = todayISO()) {
  const item = amazonItem(key);
  const prev = draft.amazon.items[key];
  const asked = item?.asked === 1;
  const isRevisit = Boolean(prev);
  const revisits = isRevisit ? (prev?.revisits ?? 0) + 1 : 0;
  const outcome = item?.type === "lc" ? input.outcome ?? "independent" : void 0;
  const revisitOn = outcome && item ? nextRevisit(outcome, asked, today, revisits) : void 0;
  const history = prev ? [...prev.history ?? [], { on: today, ...prev.outcome ? { outcome: prev.outcome } : {}, ...prev.revisitOn ? { revisitOn: prev.revisitOn } : {} }] : void 0;
  draft.amazon.items[key] = {
    doneOn: prev?.doneOn ?? today,
    ...history?.length ? { history } : {},
    ...outcome ? { outcome } : {},
    ...input.minutes !== void 0 ? { minutes: input.minutes } : prev?.minutes !== void 0 ? { minutes: prev.minutes } : {},
    ...input.note ? { note: input.note } : prev?.note ? { note: prev.note } : {},
    ...revisitOn ? { revisitOn } : {},
    revisits
  };
  const log = draft.days[today] ??= { planned: [], completed: [] };
  const id = isRevisit ? `rev:${key}` : key;
  if (!log.completed.includes(id)) log.completed.push(id);
}
function revisionsDue(state, today = todayISO()) {
  return Object.entries(state.amazon.items).filter(([, log]) => log.revisitOn && log.revisitOn <= today).sort(([, a], [, b]) => (a.revisitOn ?? "").localeCompare(b.revisitOn ?? "")).map(([key]) => amazonItem(key)).filter((i) => Boolean(i));
}

// src/data/routine.ts
var PREP_NOTE = "Timer on, phone in another room. Restate, brute force, improve, code, dry run, complexity. Log every outcome honestly.";
var WALK_NOTE = "A brisk pace in the society. Call home while you walk; you come back lighter and the day settles.";
var WEEKDAY = [
  { id: "wake", start: "wakeTime", end: "exerciseStart", label: "Wake \xB7 water \xB7 morning supplement", kind: "wake", note: "A glass of water, the morning supplement, daylight before the phone. The kit is laid out from last night, so there is nothing to decide." },
  { id: "am-run", start: "exerciseStart", end: "exerciseEnd", label: "Run + exercise \xB7 warm-up, run, core", kind: "move", when: "run", note: "Today\u2019s session is on the Fitness tab: the home warm-up, the run, then the strength and core sets. Log the km before your bath." },
  { id: "am-rest", start: "exerciseStart", end: "exerciseEnd", label: "Rest morning \xB7 stretch", kind: "routine", when: "rest", note: "Planned rest. Fifteen minutes of stretching and a slow walk; the night walk still stands." },
  { id: "am-easy", start: "exerciseStart", end: "exerciseEnd", label: "Easy morning \xB7 stretch", kind: "routine", when: "evening", note: "The run is after block 1 today. Ten minutes of stretching now, then an unhurried start." },
  { id: "ready", start: "exerciseEnd", end: "officeStart", label: "Bath \xB7 breakfast + protein shake", kind: "meal", note: "The shake within half an hour of the run, then protein first: eggs, paneer, curd or a besan chilla before anything sweet. Out of the door by 10:00 AM." },
  { id: "office", start: "officeStart", end: "officeEnd", label: "Office", kind: "work", study: "office", note: "At your desk by 10:15 AM. The job comes first; the r\xE9sum\xE9 lines come from here. Pack fruit or chana so the 4 pm craving already has an answer." },
  { id: "settle", start: "officeEnd", end: "studyBlock1Start", label: "Head home \xB7 reset", kind: "free", note: "Out at 5:00 PM, the trip home, change, wash your face, something small to eat. The block starts at 5:30 PM sharp." },
  { id: "block1", start: "studyBlock1Start", end: "studyBlock1End", label: "Surprise prep", general: "AI track \u2014 revise, then the next module", kind: "study", study: "deep", note: PREP_NOTE },
  { id: "eve-break", start: "studyBlock1End", end: "studyBlock1End+15", label: "Break \xB7 water \xB7 on your feet", kind: "free", when: "noevening", note: "Fifteen minutes away from the screen and off the phone. Refill the bottle, walk around the house, then sit down for the 7:45 PM session." },
  { id: "eve-ai", start: "studyBlock1End+15", end: "dinnerStart", label: "Surprise prep \u2014 second set", general: "AI track \u2014 Apna, second session", kind: "study", study: "course", when: ["apna", "noevening"], note: "The next Apna module, code typed in, a few lines of notes after. This slot turns into system design the day Apna is done." },
  { id: "eve-design", start: "studyBlock1End+15", end: "dinnerStart", label: "System design \u2014 one topic", general: "System design \u2014 one topic", kind: "study", study: "design", when: ["noapna", "noevening"], note: "One topic: watch or read it, then explain it out loud in your own words with a small diagram. Tick it only when you can do that without notes." },
  { id: "pm-run", start: "studyBlock1End", end: "dinnerStart", label: "Evening run \xB7 warm-up, run, core", kind: "move", when: "evening", note: "The morning run, moved here for today: same session from the Fitness tab, km logged when you are back. The 7:45 PM session picks up tomorrow." },
  { id: "dinner", start: "dinnerStart", end: "studyBlock2Start", label: "Protein dinner", kind: "meal", note: "Tonight\u2019s plate is on My Day. Protein first, vegetables next, roti or rice last. The kitchen closes after this." },
  { id: "block2", start: "studyBlock2Start", end: "studyBlock2End-45", label: "Lecture block", general: "Java DSA \u2014 Alpha lecture and its questions", kind: "study", study: "lecture", note: "One Alpha part, notes open, code along. Pause the video and type it yourself; watching is not learning." },
  { id: "sheet", start: "studyBlock2End-45", end: "studyBlock2End", label: "Surprise prep \u2014 one more set", general: "DSA sheet \u2014 on your own", kind: "study", study: "sheet", note: "Timer on and no hints for the first 25 minutes. Then log how it went: on your own, with a hint, or from the solution. Misses come back as cold re-solves." },
  { id: "walk", start: "studyBlock2End", end: "walkEnd", label: "Walk \xB7 call home", kind: "walk", note: WALK_NOTE },
  { id: "block3", start: "walkEnd", end: "studyBlock3End", label: "Night supplement + warm milk \xB7 revise \xB7 plan", kind: "study", study: "review", when: "block3", note: "Warm milk with the night supplement. Five minutes on what you learned today, five on the mistakes notebook, then log today, write tomorrow\u2019s line, lay out the running kit and arm the alarm." },
  { id: "sleep", start: "studyBlock3End", end: "wakeTime", label: "Sleep \xB7 lights out", kind: "sleep", when: "block3", note: "Screens off, phone across the room. Seven hours forty-five: the 8:00 AM run and the 5:30 PM block both run on it." },
  { id: "sleep-early", start: "walkEnd", end: "wakeTime", label: "Sleep", kind: "sleep", when: "noblock3", note: "Screens off. A longer night tonight is tomorrow\u2019s better run." }
];
var SATURDAY = [
  { id: "sat-wake", start: "weekendWakeTime", end: "weekendWakeTime+15", label: "Wake slow \xB7 water \xB7 morning supplement", kind: "wake", note: "No alarm panic. Water and the morning supplement, then shoes." },
  { id: "sat-move", start: "weekendWakeTime+15", end: "weekendWakeTime+75", label: "Longer easy run", kind: "move", note: "Slower and longer than a weekday, at a pace where you could still talk." },
  { id: "sat-breakfast", start: "weekendWakeTime+75", end: "weekendWakeTime+120", label: "Shower \xB7 breakfast + protein shake", kind: "meal", note: "The shake after the long run, then a proper meal before the long block." },
  { id: "sat-a", start: "weekendWakeTime+120", end: "weekendWakeTime+300", label: "Surprise prep \u2014 the week\u2019s hardest set", general: "AI track \u2014 the long block", kind: "study", study: "deep", note: "Three uninterrupted hours, the longest block of your week. Mocks and asked problems go here." },
  { id: "sat-lunch", start: "weekendWakeTime+300", end: "weekendWakeTime+390", label: "Lunch \xB7 rest", kind: "meal", note: "Eat, walk ten minutes, lie down for twenty if you need it." },
  { id: "sat-design", start: "weekendWakeTime+390", end: "weekendWakeTime+510", label: "System design \u2014 one idea, one design", general: "System design \u2014 one idea, one design", kind: "study", study: "design", note: "Learn the concept first, then design a system with it on paper, out loud: requirements, numbers, API, data model, diagram, one deep dive. The topics are in Surprise Prep, System design." },
  { id: "sat-freelance", start: "weekendWakeTime+510", end: "weekendWakeTime+630", label: "Startup & freelance", kind: "work", when: "freelance", note: "The week\u2019s biggest startup block. Ship one thing a user or client can see." },
  { id: "sat-free", start: "weekendWakeTime+630", end: "20:30", label: "Your time \xB7 friends", kind: "free", when: "freelance", note: "Fully earned. No laptop." },
  { id: "sat-free", start: "weekendWakeTime+510", end: "20:30", label: "Your time \xB7 friends", kind: "free", when: "nofreelance", note: "Fully earned. No laptop." },
  { id: "sat-dinner", start: "20:30", end: "21:15", label: "Protein dinner", kind: "meal", note: "Dinner out with friends works: paneer or egg dishes, grilled over fried, no dessert, no cold drinks. Home by 9:15 PM for the Alpha part." },
  { id: "sat-c", start: "21:15", end: "22:15", label: "Light block \u2014 revision", general: "Java DSA \u2014 Alpha part", kind: "study", study: "light", note: "Re-solves, an LP story said out loud, the mistakes notebook." },
  { id: "sat-walk", start: "22:15", end: "23:15", label: "Evening walk \xB7 call home", kind: "walk", note: WALK_NOTE },
  { id: "sat-plan", start: "23:15", end: "weekendSleepTime", label: "Night supplement + warm milk \xB7 plan Sunday", kind: "routine", note: "Warm milk with the night supplement, today\u2019s numbers in, tomorrow in one line, screens off." },
  { id: "sat-sleep", start: "weekendSleepTime", end: "weekendWakeTime", label: "Sleep", kind: "sleep", note: "A full night." }
];
var SUNDAY = [
  { id: "sun-wake", start: "weekendWakeTime", end: "weekendWakeTime+15", label: "Wake slow \xB7 water \xB7 morning supplement", kind: "wake", note: "Another full night behind you. Water and the morning supplement first." },
  { id: "sun-move", start: "weekendWakeTime+15", end: "weekendWakeTime+60", label: "Recovery walk + stretch", kind: "move", note: "Legs rest today. A brisk walk and twenty minutes of stretching keep the habit without the load." },
  { id: "sun-breakfast", start: "weekendWakeTime+60", end: "weekendWakeTime+120", label: "Shower \xB7 breakfast + protein shake", kind: "meal", note: "Unhurried. The shake goes with breakfast on a rest day too." },
  { id: "sun-a", start: "weekendWakeTime+120", end: "weekendWakeTime+300", label: "Surprise prep \u2014 clear the carry-over", general: "AI track \u2014 clear the carry-over", kind: "study", study: "deep", note: "Anything still open from the week goes first, so Monday starts clean." },
  { id: "sun-lunch", start: "weekendWakeTime+300", end: "weekendWakeTime+390", label: "Lunch \xB7 rest", kind: "meal", note: "Home food if you can. Cook extra for Monday." },
  { id: "sun-mock", start: "weekendWakeTime+390", end: "weekendWakeTime+450", label: "Mock or timed set", general: "Java DSA \u2014 Alpha part", kind: "study", study: "dsa", note: "One Alpha part with its questions, typed, not watched." },
  { id: "sun-sheet", start: "weekendWakeTime+450", end: "weekendWakeTime+510", label: "DSA sheet \u2014 against the clock", general: "DSA sheet \u2014 against the clock", kind: "study", study: "sheet", note: "Two problems under time, out loud, no hints. Log the solve times and how each one went." },
  // 5 Dec 2026: an hour of the Sunday startup block became time for himself and friends; study is untouched.
  { id: "sun-freelance", start: "weekendWakeTime+510", end: "weekendWakeTime+570", label: "Startup & freelance", kind: "work", when: "freelance", note: "One focused hour: close the week\u2019s startup and client loose ends so Monday evening is free." },
  { id: "sun-free", start: "weekendWakeTime+570", end: "19:30", label: "Your time \xB7 friends", kind: "free", when: "freelance", note: "Back by 7:30 PM so Sunday night resets the week." },
  { id: "sun-free", start: "weekendWakeTime+510", end: "19:30", label: "Your time \xB7 friends", kind: "free", when: "nofreelance", note: "Back by 7:30 PM so Sunday night resets the week." },
  { id: "sun-dinner", start: "19:30", end: "20:15", label: "Protein dinner", kind: "meal", note: "Light and early." },
  { id: "sun-review", start: "20:15", end: "21:00", label: "Weekly review \xB7 plan the week", kind: "study", study: "review", note: "Progress tab. Name one thing that slipped and the one change that fixes it." },
  { id: "sun-lecture", start: "21:00", end: "22:00", label: "Lecture block", general: "AI track \u2014 lecture block", kind: "study", study: "lecture", when: "nostories", note: "A shorter lecture to end the week warm." },
  { id: "sun-stories", start: "21:00", end: "22:00", label: "Stories \u2014 two STAR stories, out loud", general: "Stories \u2014 two STAR stories, out loud", kind: "study", study: "stories", when: "stories", note: "Two questions: Situation, Task, Action, Result, one number each. Then say each in under two minutes, out loud, recorded once." },
  { id: "sun-walk", start: "22:00", end: "23:00", label: "Evening walk \xB7 call home", kind: "walk", note: WALK_NOTE },
  { id: "sun-prep", start: "23:00", end: "weekendSleepTime", label: "Night supplement + warm milk \xB7 prep Monday", kind: "routine", note: "Warm milk with the night supplement; bag, clothes, office snacks; today\u2019s numbers in; Monday in one line; arm the alarm." },
  { id: "sun-sleep", start: "weekendSleepTime", end: "wakeTime", label: "Sleep \u2014 Monday starts at wake-up", kind: "sleep", note: "Screens off." }
];
var KICKOFF = [
  { id: "k-a", start: "kickoffFrom", end: "kickoffFrom+120", label: "Block 1 \u2014 AI track, revise then new", kind: "study", study: "deep", when: "kick-long", note: "First 20\u201330 minutes: write what you remember from your last modules, then check. Then the next module, typed, not watched." },
  { id: "k-break", start: "kickoffFrom+120", end: "kickoffFrom+150", label: "Break \xB7 water \xB7 10-minute walk", kind: "free", when: "kick-long", note: "Away from the screen. Not the phone." },
  { id: "k-b", start: "kickoffFrom+150", end: "dinnerStart", label: "Block 2 \u2014 AI track, next module", kind: "study", study: "deep", when: "kick-long", note: "Finish the module and push the notebook before dinner." },
  { id: "k-one", start: "kickoffFrom", end: "dinnerStart", label: "Study block \u2014 AI track, revise then new", kind: "study", study: "deep", when: "kick-short", note: "Recall first, then the next module." },
  { id: "k-dinner", start: "dinnerStart", end: "studyBlock2Start", label: "Protein dinner", kind: "meal", when: "kick-early", note: "Tonight\u2019s plate is on My Day. The kitchen closes after this." },
  { id: "k-night", start: "studyBlock2Start", end: "studyBlock2End", label: "Java DSA \u2014 Alpha, lecture 1", kind: "study", study: "lecture", when: "kick-early", note: "Set up Java, then the first Alpha parts and their questions. Type every line." },
  { id: "k-walk", start: "studyBlock2End", end: "walkEnd", label: "Evening walk \xB7 call home", kind: "walk", when: "kick-early", note: WALK_NOTE },
  { id: "k-plan", start: "walkEnd", end: "studyBlock3End", label: "Night supplement + warm milk \xB7 revise \xB7 plan", kind: "study", study: "review", when: "kick-early", note: "Warm milk with the night supplement, one page of what you learned today from memory, tomorrow in one line, shoes by the door." },
  // After dinner, back from a late run (5 Dec 2026): one lecture, the night routine, sleep on time.
  { id: "k-late", start: "kickoffFrom", end: "kickoffFrom+90", label: "Day 1 lecture \u2014 revise 10 minutes, then the next module", kind: "study", study: "deep", when: "kick-late", note: "Ten minutes writing what you remember from your last module, then the next one, code typed in. One module tonight is a real Day 1." },
  { id: "k-late-plan", start: "kickoffFrom+90", end: "studyBlock3End", label: "Night supplement + warm milk \xB7 revise \xB7 plan", kind: "study", study: "review", when: "kick-late", note: "Warm milk with the night supplement, then three lines on tonight\u2019s module and tomorrow in one line. Arm the alarm before you put the phone down." },
  { id: "k-sleep", start: "studyBlock3End", end: "kickoffNextWake", label: "Sleep", kind: "sleep", note: "Screens off. Tomorrow starts with water, the morning supplement and the run." }
];
var ROUTINES = {
  weekday: WEEKDAY,
  saturday: SATURDAY,
  sunday: SUNDAY,
  kickoff: KICKOFF
};
var DAY_TYPE_LABEL = {
  weekday: "Weekday",
  saturday: "Saturday",
  sunday: "Sunday",
  kickoff: "Restart day"
};

// src/engine/clock.ts
var HHMM3 = /^\d{1,2}:\d{2}$/;
var toMinutes = (hhmm3) => {
  const [h, m] = hhmm3.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
};
var toHHMM = (minutes) => {
  const m = (minutes % 1440 + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};
var forwardMinutes = (a, b) => ((toMinutes(b) - toMinutes(a)) % 1440 + 1440) % 1440;
function blockMinutes(start, end) {
  const a = toMinutes(start);
  const b = toMinutes(end);
  if (b === a) return 0;
  if (b > a) return b - a;
  const wrapped = 24 * 60 - a + b;
  return wrapped > 14 * 60 ? 0 : wrapped;
}
function dayClock(hhmm3) {
  const m = toMinutes(hhmm3);
  return m < DAY_START_HOUR * 60 ? m + 1440 : m;
}
function formatClock(hhmm3) {
  if (!HHMM3.test(hhmm3)) return hhmm3;
  const total = toMinutes(hhmm3) % 1440;
  const h = Math.floor(total / 60);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(total % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}
function formatClockRange(start, end) {
  const a = formatClock(start);
  const b = formatClock(end);
  const [ta, pa] = a.split(" ");
  const [tb, pb] = b.split(" ");
  return pa === pb ? `${ta}\u2013${tb} ${pb}` : `${a} \u2013 ${b}`;
}
function formatHM(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

// src/engine/day-edit.ts
var TOMORROW = "tomorrow";
var MIN_BLOCK = 5;
var SKIPPABLE = /* @__PURE__ */ new Set(["study", "work", "walk"]);
var TARGETS = /* @__PURE__ */ new Set(["study", "work", "free"]);
var canSkip = (slot) => SKIPPABLE.has(slot.kind) && slot.study !== "office";
var canTarget = (slot) => TARGETS.has(slot.kind) && slot.study !== "office" && !slot.skipped;
function dayEditFor(state, date) {
  const e = state.dayEdits[date];
  if (!e) return void 0;
  const any = Object.keys(e.starts ?? {}).length > 0 || (e.skipped?.length ?? 0) > 0 || Object.keys(e.moves ?? {}).length > 0 || (e.shift ?? 0) > 0 || Boolean(e.busy);
  return any ? e : void 0;
}
var EVENING_FROM = dayClock("17:00");
function shiftFrom(slots) {
  return slots.findIndex((s) => s.kind === "study" && s.study !== "office" && dayClock(s.start) >= EVENING_FROM);
}
function shiftEvening(slots, minutes) {
  const k = shiftFrom(slots);
  if (k < 0 || minutes <= 0) return;
  const prev = slots[k - 1];
  for (let i = k; i < slots.length; i += 1) {
    const s = slots[i];
    s.start = toHHMM(toMinutes(s.start) + minutes);
    if (s.kind !== "sleep") s.end = toHHMM(toMinutes(s.end) + minutes);
    s.edited = true;
  }
  if (prev) {
    prev.end = slots[k].start;
    prev.edited = true;
  }
}
function previousOf(slots, i) {
  const prev = slots[i === 0 ? slots.length - 1 : i - 1];
  const slot = slots[i];
  return prev && slot && prev !== slot && prev.end === slot.start ? prev : null;
}
function boundaryOk(slots, i, t2) {
  const slot = slots[i];
  if (!slot || !HHMM3.test(t2)) return false;
  const prev = previousOf(slots, i);
  if (!prev) {
    const left = forwardMinutes(t2, slot.end);
    return left >= MIN_BLOCK && left <= blockMinutes(slot.start, slot.end) + forwardMinutes(t2, slot.start);
  }
  const into = forwardMinutes(prev.start, t2);
  const span3 = forwardMinutes(prev.start, slot.end);
  return into >= MIN_BLOCK && span3 - into >= MIN_BLOCK;
}
function span(s) {
  const a = dayClock(s.start);
  const b = dayClock(s.end);
  return [a, b <= a ? b + 1440 : b];
}
function blockOut(slots, busy) {
  const from = dayClock(busy.start);
  const to = dayClock(busy.end) > from ? dayClock(busy.end) : dayClock(busy.end) + 1440;
  const out = [];
  for (const s of slots) {
    const [a, b] = span(s);
    if (b <= from || a >= to) out.push(s);
    else if (a < from && b > to) out.push({ ...s, end: busy.start, edited: true }, { ...s, id: `${s.id}~2`, start: busy.end, items: [], used: 0, edited: true });
    else if (a < from) out.push({ ...s, end: busy.start, edited: true });
    else if (b > to) out.push({ ...s, start: busy.end, edited: true });
  }
  out.push({
    id: "busy",
    label: busy.label,
    kind: "free",
    start: busy.start,
    end: busy.end,
    capacity: 0,
    items: [],
    used: 0,
    note: "Blocked out for this day. The plan works around it; what no longer fits continues tomorrow.",
    edited: true
  });
  return out.sort((x, y) => span(x)[0] - span(y)[0]);
}
function applyDayEdit(slots, edit) {
  if (!edit) return slots;
  let out = slots.map((s) => ({ ...s }));
  if (edit.shift) shiftEvening(out, edit.shift);
  if (edit.busy) out = blockOut(out, edit.busy);
  out.forEach((slot, i) => {
    const t2 = edit.starts?.[slot.id];
    if (!t2 || t2 === slot.start || !boundaryOk(out, i, t2)) return;
    const prev = previousOf(out, i);
    if (prev) {
      prev.end = t2;
      prev.edited = true;
    }
    slot.start = t2;
    slot.edited = true;
  });
  const skipped = new Set(edit.skipped ?? []);
  for (const s of out) {
    if (s.study && s.study !== "office" && s.study !== "review") s.capacity = blockMinutes(s.start, s.end);
    if (skipped.has(s.id) && canSkip(s)) {
      s.skipped = true;
      s.capacity = 0;
    }
  }
  return out;
}
function placePinned(slots, items, edit) {
  const moves = edit?.moves;
  if (!moves) return items;
  const rest = [];
  for (const item of items) {
    const target = moves[item.id];
    const slot = target && target !== TOMORROW ? slots.find((s) => s.id === target && canTarget(s)) : void 0;
    if (!slot) {
      rest.push(item);
      continue;
    }
    slot.items.push({ ...item, pinned: true });
    slot.used += item.minutes;
  }
  return rest;
}
var editOf = (draft, date) => draft.dayEdits[date] ??= {};
function tidy(draft, date) {
  const e = draft.dayEdits[date];
  if (!e) return;
  if (e.starts && Object.keys(e.starts).length === 0) delete e.starts;
  if (e.skipped && e.skipped.length === 0) delete e.skipped;
  if (e.moves && Object.keys(e.moves).length === 0) delete e.moves;
  if (e.shift !== void 0 && e.shift <= 0) delete e.shift;
  if (e.busy === void 0) delete e.busy;
  if (Object.keys(e).length === 0) delete draft.dayEdits[date];
}
function setBusy(draft, date, busy) {
  const e = editOf(draft, date);
  if (busy && HHMM3.test(busy.start) && HHMM3.test(busy.end) && busy.start !== busy.end) {
    e.busy = { start: busy.start, end: busy.end, label: busy.label.trim().slice(0, 60) || "Busy" };
  } else delete e.busy;
  tidy(draft, date);
}
function setEveningShift(draft, date, minutes) {
  const e = editOf(draft, date);
  if (minutes && minutes > 0) e.shift = minutes;
  else delete e.shift;
  tidy(draft, date);
}
function setBlockStart(draft, date, slotId, hhmm3) {
  const e = editOf(draft, date);
  if (hhmm3 && HHMM3.test(hhmm3)) (e.starts ??= {})[slotId] = hhmm3;
  else if (e.starts) delete e.starts[slotId];
  tidy(draft, date);
}
function setSkipped(draft, date, slotId, skipped) {
  const e = editOf(draft, date);
  const set = new Set(e.skipped ?? []);
  if (skipped) set.add(slotId);
  else set.delete(slotId);
  e.skipped = [...set];
  tidy(draft, date);
}
function moveItem(draft, date, itemId, target) {
  const e = editOf(draft, date);
  const was = e.moves?.[itemId];
  if (target) (e.moves ??= {})[itemId] = target;
  else if (e.moves) delete e.moves[itemId];
  const log = draft.days[date];
  if (log && target === TOMORROW) log.planned = log.planned.filter((id) => id !== itemId);
  if (log && was === TOMORROW && target !== TOMORROW && !log.planned.includes(itemId)) log.planned.push(itemId);
  tidy(draft, date);
}
function resetDay(draft, date) {
  const log = draft.days[date];
  for (const [id, target] of Object.entries(draft.dayEdits[date]?.moves ?? {})) {
    if (log && target === TOMORROW && !log.planned.includes(id)) log.planned.push(id);
  }
  delete draft.dayEdits[date];
}

// src/data/foundation/apna.ts
var part = (n, title, minutes = 90) => ({
  id: `ap-${String(n).padStart(2, "0")}`,
  title: `${title} (${n})`,
  mandatory: true,
  estMinutes: minutes
});
var APNA_SUBJECTS = [
  {
    id: "ap-python",
    tier: 1,
    name: "Python",
    source: "Apna Prime \xB7 modules 3\u20139",
    track: "backend",
    blurb: "You write Python professionally \u2014 run these fast and spend the saved time on the gaps.",
    milestones: [
      { ...part(3, "Course Introduction", 30), proof: "watch" },
      { ...part(4, "Python Fundamentals Part 1"), proof: "watch" },
      { ...part(5, "Python Fundamentals Part 2"), proof: "watch" },
      { ...part(6, "Python Fundamentals Part 3"), proof: "watch" },
      { ...part(7, "Python Fundamentals Part 4"), proof: "watch" },
      { ...part(8, "Python Fundamentals Part 5"), proof: "watch" },
      // Optional since 5 Dec 2026: Python is already installed and used daily at work.
      { ...part(9, "Installation", 30), proof: "watch", mandatory: false }
    ]
  },
  {
    id: "ap-data",
    tier: 1,
    name: "Data \u2014 NumPy, Pandas, SQL, Visualisation",
    source: "Apna Prime \xB7 modules 10\u201321",
    track: "ai",
    blurb: "The layer every model sits on. SQL here is separately interview-critical.",
    milestones: [
      { ...part(10, "Phase 2: Data", 30), proof: "watch" },
      { ...part(11, "NumPy (Numerical Python)"), proof: "implement" },
      { ...part(12, "Pandas Part 1"), proof: "implement" },
      { ...part(13, "Pandas Part 2"), proof: "implement" },
      { ...part(14, "Data Collection"), proof: "implement" },
      { ...part(15, "SQL Part 1"), proof: "exercise" },
      { ...part(16, "SQL Part 2"), proof: "exercise" },
      { ...part(17, "Data Collection (continuation)", 60), proof: "implement" },
      { ...part(19, "Web Scraping (Activity)"), proof: "implement" },
      { ...part(20, "Data Visualization Part 1"), proof: "implement" },
      { ...part(21, "Data Visualization Part 2"), proof: "implement" }
    ]
  },
  {
    id: "ap-math",
    tier: 1,
    name: "Math for AI",
    source: "Apna Prime \xB7 modules 22\u201324",
    track: "ai",
    blurb: "Enough probability, linear algebra and calculus that backprop and attention read as mechanics.",
    milestones: [
      { ...part(22, "Math for AI \u2014 Probability"), proof: "notes" },
      { ...part(23, "Math for AI \u2014 Linear Algebra"), proof: "notes" },
      { ...part(24, "Math for AI \u2014 Calculus"), proof: "notes" }
    ]
  },
  {
    id: "ap-ml",
    tier: 1,
    name: "Machine Learning",
    source: "Apna Prime \xB7 modules 25\u201336",
    track: "ai",
    blurb: "Supervised and unsupervised, including both minor projects \u2014 those are your first portfolio pieces.",
    milestones: [
      { ...part(25, "Starting with Machine Learning", 60), proof: "watch" },
      { ...part(26, "Supervised ML Part 1"), proof: "implement" },
      { ...part(27, "Supervised ML Part 2"), proof: "implement" },
      { ...part(28, "Supervised ML Part 3"), proof: "implement" },
      { ...part(29, "Scratch Implementations", 120), proof: "implement" },
      { ...part(30, "CreditWise Loan System \u2014 minor project", 180), proof: "project" },
      { ...part(31, "Supervised ML Part 4"), proof: "implement" },
      { ...part(32, "Supervised ML Part 5"), proof: "implement" },
      { ...part(33, "Supervised ML Part 6"), proof: "implement" },
      { ...part(34, "Unsupervised ML Part 1"), proof: "implement" },
      { ...part(35, "Unsupervised ML Part 2"), proof: "implement" },
      { ...part(36, "SmartCart Clustering System \u2014 minor project", 180), proof: "project" }
    ]
  },
  {
    id: "ap-tools",
    tier: 1,
    name: "Terminal & Git",
    source: "Apna Prime \xB7 modules 37\u201338",
    track: "devops",
    blurb: "Mostly familiar ground. Quick to clear.",
    milestones: [
      // Optional since 5 Dec 2026: he lives in the terminal at work; Git & GitHub stays.
      { ...part(37, "Terminal", 60), proof: "watch", mandatory: false },
      { ...part(38, "Git & GitHub"), proof: "implement" }
    ]
  },
  {
    id: "ap-dl",
    tier: 1,
    name: "Deep Learning",
    source: "Apna Prime \xB7 modules 39\u201355, 60",
    track: "ai",
    blurb: "The largest block in the course. Reinforcement learning is optional \u2014 low relevance for LLM roles.",
    milestones: [
      { ...part(39, "Deep Learning Part 1"), proof: "watch" },
      { ...part(40, "Deep Learning Part 2"), proof: "watch" },
      { ...part(41, "Deep Learning Part 3"), proof: "implement" },
      { ...part(42, "Deep Learning Part 4"), proof: "implement" },
      { ...part(43, "Deep Learning Part 5"), proof: "implement" },
      { ...part(44, "Deep Learning Part 6"), proof: "implement" },
      { ...part(45, "Reinforcement Learning Part 1"), proof: "watch", mandatory: false },
      { ...part(46, "Reinforcement Learning Part 2"), proof: "watch", mandatory: false },
      { ...part(47, "Reinforcement Learning Part 3"), proof: "watch", mandatory: false },
      { ...part(49, "Deep Learning Part 7"), proof: "implement" },
      { ...part(50, "Deep Learning Part 8"), proof: "implement" },
      { ...part(51, "Text Summarizer \u2014 minor project", 180), proof: "project" },
      { ...part(54, "Deep Learning Part 9"), proof: "implement" },
      { ...part(55, "Deep Learning Part 10"), proof: "implement" },
      { ...part(60, "Deep Learning Part 11"), proof: "implement" }
    ]
  },
  {
    id: "ap-apps",
    tier: 1,
    name: "OpenAI APIs, Flask & Agentic AI",
    source: "Apna Prime \xB7 modules 56, 59, 61",
    track: "ai",
    blurb: "Where a model stops being a notebook and gets a URL. Reuses your Flask background directly.",
    milestones: [
      { ...part(56, "OpenAI APIs", 120), proof: "implement" },
      { ...part(59, "Working with Flask", 120), proof: "implement" },
      { ...part(61, "Agentic AI", 150), proof: "implement" }
    ]
  },
  {
    id: "ap-projects",
    tier: 1,
    name: "AI Projects Module",
    source: "Apna Prime \xB7 AI Projects Module",
    track: "project",
    blurb: "Four two-phase builds. These are the most portfolio-ready work in the whole course \u2014 finish them properly.",
    milestones: [
      { id: "ap-p1a", title: "Intelligent AI Attendance \u2014 Face & Voice (Phase 1)", proof: "project", mandatory: true, estMinutes: 150 },
      { id: "ap-p1b", title: "Intelligent AI Attendance (Phase 2)", proof: "project", mandatory: true, estMinutes: 150 },
      { id: "ap-p2a", title: "Neural Style Transfer with AdaIN (Phase 1)", proof: "project", mandatory: true, estMinutes: 150 },
      { id: "ap-p2b", title: "Neural Style Transfer with AdaIN (Phase 2)", proof: "project", mandatory: true, estMinutes: 150 },
      { id: "ap-p3a", title: "Real-time AI Gym Trainer (Phase 1)", proof: "project", mandatory: true, estMinutes: 150 },
      { id: "ap-p3b", title: "Real-time AI Gym Trainer (Phase 2)", proof: "project", mandatory: true, estMinutes: 150 },
      { id: "ap-p4a", title: "AI Resume ATS System (Phase 1)", proof: "project", mandatory: true, estMinutes: 150 },
      { id: "ap-p4b", title: "AI Resume ATS System (Phase 2)", proof: "project", mandatory: true, estMinutes: 150 },
      { id: "ap-cicd", title: "CI/CD \u2014 Complete Tutorial", proof: "watch", mandatory: false, estMinutes: 120 },
      { id: "ap-k8s", title: "Kubernetes", proof: "watch", mandatory: false, estMinutes: 120 }
    ]
  }
];

// src/data/foundation/fiveme.ts
var FIVEME_SUBJECTS = [
  {
    id: "fm-nlp",
    tier: 2,
    name: "Natural Language Processing",
    source: "5ME \xB7 NLP",
    track: "ai",
    blurb: "The groundwork under every LLM: how text becomes tokens and vectors.",
    milestones: [
      { id: "fm-nlp-1", title: "NLP intro, NLTK/spaCy, core concepts, regex, text preprocessing", proof: "notes", mandatory: true, estMinutes: 120 },
      { id: "fm-nlp-2", title: "Tokenization (BPE, WordPiece), stemming vs lemmatization, POS, NER", proof: "implement", mandatory: true, estMinutes: 120 },
      { id: "fm-nlp-3", title: "Bag of Words, TF-IDF, Word2Vec, similarity metrics", proof: "implement", mandatory: true, estMinutes: 150 },
      { id: "fm-nlp-4", title: "Topic modelling, classical text classifiers, BLEU/ROUGE, deployment", proof: "watch", mandatory: false, estMinutes: 150 }
    ]
  },
  {
    id: "fm-transformers",
    tier: 2,
    name: "Transformers",
    source: "5ME \xB7 Transformers",
    track: "ai",
    blurb: "Goes much deeper than Apna \u2014 through the actual paper, ending with a Nano LLM you build yourself.",
    milestones: [
      { id: "fm-tf-1", title: "History \u2014 RNN/LSTM, Seq2Seq, BERT, GPT, instruction tuning", proof: "notes", mandatory: true, estMinutes: 120 },
      { id: "fm-tf-2", title: '"Attention Is All You Need" \u2014 encoder/decoder, BERT vs GPT vs T5', proof: "notes", mandatory: true, estMinutes: 150 },
      { id: "fm-tf-3", title: "Attention mechanism \u2014 Q/K/V, self-attention, multi-head, masked", proof: "notes", mandatory: true, estMinutes: 150 },
      { id: "fm-tf-4", title: "Build a Nano LLM \u2014 tokenizer, transformer blocks in PyTorch, training loop", proof: "project", mandatory: true, estMinutes: 240 }
    ]
  },
  {
    id: "fm-prompt",
    tier: 2,
    name: "Prompt Engineering",
    source: "5ME \xB7 Prompt Engineering",
    track: "ai",
    blurb: "Treated as an engineering discipline \u2014 versioned, evaluated \u2014 rather than a bag of tricks.",
    milestones: [
      { id: "fm-pe-1", title: "Prompt anatomy, system/user/assistant roles, core principles", proof: "notes", mandatory: true, estMinutes: 120 },
      { id: "fm-pe-2", title: "Zero/one/few-shot, role and persona, task and constraint prompting, output control", proof: "implement", mandatory: true, estMinutes: 150 },
      { id: "fm-pe-3", title: "CoT, self-consistency, ToT, ReAct, prompt chaining, templates, evaluating prompts", proof: "implement", mandatory: true, estMinutes: 150 }
    ]
  },
  {
    id: "fm-rag",
    tier: 2,
    name: "RAG \u2014 VectorDB & LlamaIndex",
    source: "5ME \xB7 VectorDB",
    track: "ai",
    blurb: "You have RAG exposure already. The bar here is measured retrieval quality, not another demo.",
    milestones: [
      { id: "fm-vdb-1", title: "Vectors, embedding models, similarity metrics, RDBMS vs VectorDB", proof: "notes", mandatory: true, estMinutes: 120 },
      { id: "fm-vdb-2", title: "ChromaDB and FAISS hands-on \u2014 index, persist, query your own PDFs", proof: "implement", mandatory: true, estMinutes: 150 },
      { id: "fm-vdb-3", title: "Pinecone and LlamaIndex \u2014 indexes, query engines, chunk size and overlap", proof: "implement", mandatory: true, estMinutes: 150 },
      { id: "fm-vdb-4", title: "RAG \u2014 chunking, advanced RAG, reranking, faithfulness and context recall", proof: "project", mandatory: true, estMinutes: 180 }
    ]
  },
  {
    id: "fm-langchain",
    tier: 2,
    name: "LangChain",
    source: "5ME \xB7 LangChain",
    track: "ai",
    blurb: "Enough to read and use it confidently \u2014 and to know when a direct API call is the better choice.",
    milestones: [
      { id: "fm-lc-1", title: "Setup, architecture, LLM vs chat models, output parsers", proof: "implement", mandatory: true, estMinutes: 120 },
      { id: "fm-lc-2", title: "Chains and memory types", proof: "implement", mandatory: true, estMinutes: 150 },
      { id: "fm-lc-3", title: "Loaders, splitters, embeddings, vector stores, retrievers, a basic RAG pipeline", proof: "project", mandatory: true, estMinutes: 180 },
      { id: "fm-lc-4", title: "Agents, tools and LCEL", proof: "implement", mandatory: true, estMinutes: 150 }
    ]
  },
  {
    id: "fm-agents",
    tier: 2,
    name: "Agentic AI",
    source: "5ME \xB7 Agentic AI",
    track: "ai",
    blurb: "The most job-relevant module in the bootcamp. Ends at multi-agent systems and MCP.",
    milestones: [
      { id: "fm-ag-1", title: "Landscape, agent types, perception, reasoning, ReAct, planning", proof: "notes", mandatory: true, estMinutes: 150 },
      { id: "fm-ag-2", title: "Tool use, prompting for agents, memory, RAG for agents", proof: "implement", mandatory: true, estMinutes: 150 },
      { id: "fm-ag-3", title: "File, code-execution and data-analysis agents", proof: "implement", mandatory: true, estMinutes: 150 },
      { id: "fm-ag-4", title: "Multi-agent systems \u2014 CrewAI, LangGraph, AutoGen, MCP", proof: "project", mandatory: true, estMinutes: 180 }
    ]
  }
];

// src/data/foundation/core.ts
var CORE_SUBJECTS = [
  {
    id: "cs-c",
    tier: 3,
    name: "PPA \u2014 C",
    source: "PPA course revision",
    track: "systems",
    blurb: "Optional since 5 Dec 2026: C is your working language and Java covers the DSA rounds; revise it only if a role asks. Your working language. Revision pace \u2014 interview-grade recall of pointers and memory.",
    milestones: [
      { id: "c-1", title: "Pointers, memory (stack vs heap), malloc/free", proof: "exercise", mandatory: false, estMinutes: 120 },
      { id: "c-2", title: "Arrays, strings, structs", proof: "exercise", mandatory: false, estMinutes: 90 },
      { id: "c-3", title: "File I/O, function pointers, recursion", proof: "implement", mandatory: false, estMinutes: 90 },
      { id: "c-4", title: "Five programs from scratch \u2014 reverse string, linked list, sort", proof: "exercise", mandatory: false, estMinutes: 150 }
    ]
  },
  {
    id: "cs-cpp",
    tier: 3,
    name: "PPA \u2014 C++",
    source: "PPA course revision",
    track: "systems",
    blurb: "Optional since 5 Dec 2026: Java is your interview language now, so C++ is not on the path to the switch. Your fastest DSA language. Target STL fluency and modern idioms.",
    milestones: [
      { id: "cpp-1", title: "Classes, objects, constructors, destructors, copy semantics", proof: "notes", mandatory: false, estMinutes: 90 },
      { id: "cpp-2", title: "Inheritance, polymorphism, virtual functions, abstract classes", proof: "notes", mandatory: false, estMinutes: 120 },
      { id: "cpp-3", title: "STL \u2014 vector, map, set, queue, stack, priority_queue", proof: "exercise", mandatory: false, estMinutes: 120 },
      { id: "cpp-4", title: "Smart pointers and move semantics (unique_ptr, shared_ptr)", proof: "notes", mandatory: false, estMinutes: 90 }
    ]
  },
  {
    id: "cs-lb",
    tier: 3,
    name: "Logic Building (LB)",
    source: "LB problem set",
    track: "dsa",
    blurb: "Optional since 29 Nov 2026: the Alpha DSA track covers the same ground with its own questions. Tick a level if you do it as extra practice.",
    milestones: [
      { id: "lb-1", title: "Level 1 \u2014 patterns, factorial/Fibonacci/GCD, prime, palindrome, digits (15 problems)", proof: "exercise", mandatory: false, estMinutes: 180 },
      { id: "lb-2", title: "Level 2 \u2014 arrays: rotate, sorting, two-pointer, sliding window (20 problems)", proof: "exercise", mandatory: false, estMinutes: 240 },
      { id: "lb-3", title: "Level 3 \u2014 strings: anagram, palindrome, prefix, roman, parentheses (15 problems)", proof: "exercise", mandatory: false, estMinutes: 180 },
      { id: "lb-4", title: "Level 4 \u2014 recursion: power, Hanoi, subsets, permutations, merge/quick sort (15 problems)", proof: "exercise", mandatory: false, estMinutes: 240 }
    ]
  },
  {
    id: "cs-dsa",
    tier: 3,
    name: "DSA Basics",
    source: "LB Level 5 \u2014 DS problems",
    track: "dsa",
    blurb: "Optional since 29 Nov 2026: every topic here is a chapter of the Alpha DSA track. Use these as revision sets once that chapter is done.",
    milestones: [
      { id: "dsa-1", title: "Linked list \u2014 reverse, detect cycle", proof: "exercise", mandatory: false, estMinutes: 120 },
      { id: "dsa-2", title: "Stack using array, queue using stack", proof: "implement", mandatory: false, estMinutes: 90 },
      { id: "dsa-3", title: "Binary tree \u2014 BFS, DFS, height", proof: "exercise", mandatory: false, estMinutes: 120 },
      { id: "dsa-4", title: "HashMap problems \u2014 two-sum, anagram groups", proof: "exercise", mandatory: false, estMinutes: 90 },
      { id: "dsa-5", title: "Basic DP \u2014 Fibonacci table, climbing stairs", proof: "exercise", mandatory: false, estMinutes: 90 }
    ]
  },
  {
    id: "cs-lsp",
    tier: 3,
    name: "Linux System Programming",
    source: "LSP course",
    track: "systems",
    blurb: "Optional since 5 Dec 2026: it does not fit before the 28 Feb target and the switch does not depend on it, so it waits until after. Direct leverage on your telecom work, and a differentiator almost no AI candidate has.",
    milestones: [
      { id: "lsp-1", title: "Processes \u2014 fork/exec/wait, process lifecycle", proof: "implement", mandatory: false, estMinutes: 150 },
      { id: "lsp-2", title: "File descriptors, I/O, pipes, redirection", proof: "implement", mandatory: false, estMinutes: 120 },
      { id: "lsp-3", title: "Threads and synchronisation \u2014 mutex, condition variables, races", proof: "implement", mandatory: false, estMinutes: 180 },
      { id: "lsp-4", title: "IPC \u2014 shared memory, message queues, semaphores", proof: "notes", mandatory: false, estMinutes: 120 },
      { id: "lsp-5", title: "Sockets \u2014 a working TCP client and server", proof: "project", mandatory: false, estMinutes: 180 },
      { id: "lsp-6", title: "Signals and the memory layout of a running process", proof: "notes", mandatory: false, estMinutes: 90 }
    ]
  }
];

// src/data/foundation/alpha.ts
var part2 = (n, title, minutes, proof = "exercise", mandatory = true) => ({
  id: `al-${String(n).padStart(2, "0")}`,
  title,
  proof,
  mandatory,
  estMinutes: minutes
});
var ALPHA_SUBJECTS = [
  {
    id: "al-basics",
    tier: 0,
    name: "Java \xB7 Basics of Programming",
    source: "Apna Alpha \xB7 Java",
    track: "java",
    blurb: "You already program in C and Python, so this is about Java syntax and speed, not new ideas.",
    milestones: [
      part2(1, "Flowcharts & pseudocode \u2014 decision making, examples", 45, "watch"),
      part2(2, "Variables & data types \u2014 first Java program, input/output, how Java code runs", 60, "implement"),
      part2(3, "Conditional statements \u2014 if/else, else-if, nested, switch", 60),
      part2(4, "Operators \u2014 arithmetic, relational, logical, assignment", 45)
    ]
  },
  {
    id: "al-loops",
    tier: 0,
    name: "Java \xB7 Loops & Functions",
    source: "Apna Alpha \xB7 Java",
    track: "java",
    blurb: "Loops, the pattern problems that train nested-loop thinking, and functions.",
    milestones: [
      part2(5, "Loops \u2014 for, while, do-while, break & continue", 60),
      part2(6, "Patterns \u2014 nested loops, basic patterns", 60),
      part2(7, "Advanced patterns \u2014 butterfly, Floyd\u2019s triangle, rhombus", 75),
      part2(8, "Functions \u2014 calling, pass by value, scope", 60)
    ]
  },
  {
    id: "al-arrays",
    tier: 0,
    name: "Java \xB7 Arrays",
    source: "Apna Alpha \xB7 Java",
    track: "dsa",
    blurb: "Where interview DSA starts: arrays in memory, then searching and sorting.",
    milestones: [
      part2(9, "Arrays \u2014 arrays in memory, passing arrays to functions", 60),
      part2(10, "Arrays \u2014 interview problems", 90),
      part2(11, "Searching \u2014 linear search, binary search", 75),
      part2(12, "Sorting \u2014 selection, bubble, insertion, counting sort", 90)
    ]
  },
  {
    id: "al-2d-strings",
    tier: 0,
    name: "Java \xB7 2D Arrays & Strings",
    source: "Apna Alpha \xB7 Java",
    track: "dsa",
    blurb: "Matrix problems and strings \u2014 the two places off-by-one bugs live.",
    milestones: [
      part2(13, "2D arrays \u2014 arrays in memory, examples", 90),
      part2(14, "Strings & StringBuilder \u2014 storage, inbuilt functions", 90)
    ]
  },
  {
    id: "al-recursion",
    tier: 0,
    name: "DSA \xB7 Recursion, Backtracking, Divide & Conquer",
    source: "Apna Alpha \xB7 DSA",
    track: "dsa",
    blurb: "The chapter the rest of DSA leans on \u2014 trees, graphs and DP are all recursion underneath.",
    milestones: [
      part2(15, "Recursion basics \u2014 mathematical induction, factorial, Fibonacci", 90),
      part2(16, "Recursion on arrays, strings and 2D arrays", 105),
      part2(17, "Divide & conquer \u2014 merge sort, quick sort", 105),
      part2(18, "Backtracking", 105)
    ]
  },
  {
    id: "al-techniques",
    tier: 0,
    name: "DSA \xB7 Bits, Complexity & Greedy",
    source: "Apna Alpha \xB7 DSA",
    track: "dsa",
    blurb: "Bit tricks, the complexity analysis every interviewer asks for, and greedy problems.",
    milestones: [
      part2(19, "Bit manipulation \u2014 binary, bitwise operators, fast exponentiation", 90),
      part2(20, "Time & space complexity \u2014 order analysis, recursive algorithms, merge sort space", 90),
      part2(21, "Greedy algorithms \u2014 the approach and classical problems", 105)
    ]
  },
  {
    id: "al-oop",
    tier: 0,
    name: "DSA \xB7 Object-Oriented Programming",
    source: "Apna Alpha \xB7 DSA",
    track: "java",
    blurb: "Basic to advanced OOP in Java \u2014 the language of low-level design rounds.",
    milestones: [
      part2(22, "Classes & objects \u2014 getters/setters, constructors, static members", 90),
      part2(23, "Overloading, abstraction, encapsulation, inheritance, polymorphism", 90),
      part2(24, "Abstract classes & interfaces", 75)
    ]
  },
  {
    id: "al-linear",
    tier: 0,
    name: "DSA \xB7 Linear Data Structures",
    source: "Apna Alpha \xB7 DSA",
    track: "dsa",
    blurb: "ArrayLists, linked lists, stacks and queues \u2014 implemented by hand, then with the collections.",
    milestones: [
      part2(25, "ArrayLists \u2014 the collections framework, solved questions", 90),
      part2(26, "Linked list \u2014 insert, delete, midpoint", 90),
      part2(27, "Linked list \u2014 merge two sorted lists, merge sort, reverse", 105),
      part2(28, "Stacks \u2014 array, dynamic, linked-list and inbuilt stacks", 90),
      part2(29, "Queues \u2014 array and dynamic queues, circular queue", 90)
    ]
  },
  {
    id: "al-trees",
    tier: 0,
    name: "DSA \xB7 Binary Trees & BST",
    source: "Apna Alpha \xB7 DSA",
    track: "dsa",
    blurb: "Tree recursion until it is automatic: traversals, height, diameter, LCA, then BSTs.",
    milestones: [
      part2(30, "Binary trees \u2014 construction, traversals", 90),
      part2(31, "Binary trees \u2014 height, diameter, LCA", 105),
      part2(32, "BST \u2014 search, insert, delete, the BST class", 105),
      part2(33, "Types of balanced BSTs", 60, "notes")
    ]
  },
  {
    id: "al-advanced",
    tier: 0,
    name: "DSA \xB7 Advanced Data Structures",
    source: "Apna Alpha \xB7 DSA",
    track: "dsa",
    blurb: "Heaps, hashing, tries, graphs and segment trees. Graphs get four parts because the PDF lists the most under them.",
    milestones: [
      part2(34, "Heaps \u2014 complete binary trees, min/max heap, insert/delete, heap sort", 105),
      part2(35, "Priority queues \u2014 implementing one, the inbuilt PriorityQueue", 75),
      part2(36, "Hashing \u2014 HashMap and HashSet, inbuilt versions, examples", 90),
      part2(37, "Hashing \u2014 hash functions, implementing insert and delete", 90),
      part2(38, "Tries \u2014 node class, insert, search, remove, questions", 105),
      part2(39, "Graphs \u2014 terminology, implementation, BFS and DFS", 105),
      part2(40, "Graphs \u2014 weighted and directed graphs, cycle detection", 105),
      part2(41, "Graphs \u2014 Dijkstra and Bellman-Ford", 105),
      part2(42, "Graphs \u2014 minimum spanning trees, Prim and Kruskal", 105),
      // Kept optional on our judgement: segment trees are rarely the focus of
      // an SDE-1 loop. Tick it if you do it; it never holds the gate shut.
      part2(43, "Segment trees \u2014 creation, range queries, mutable and immutable", 90, "exercise", false)
    ]
  },
  {
    id: "al-dp",
    tier: 0,
    name: "DSA \xB7 Dynamic Programming",
    source: "Apna Alpha \xB7 DSA",
    track: "dsa",
    blurb: "Memoization, then tabulation, then the classic families the PDF names.",
    milestones: [
      part2(44, "DP fundamentals \u2014 memoization vs tabulation, factorial, Fibonacci", 90),
      part2(45, "Knapsack", 105),
      part2(46, "LCS and edit distance", 105),
      part2(47, "Catalan numbers and matrix chain multiplication", 105)
    ]
  }
];

// src/data/foundation/engineering.ts
var link = (label, url) => ({ label, url });
var FASTAPI = link("FastAPI tutorial", "https://fastapi.tiangolo.com/tutorial/");
var LANGGRAPH = link("LangChain Academy \xB7 LangGraph", "https://academy.langchain.com/courses/intro-to-langgraph");
var WANDB = link("W&B MLOps course", "https://www.wandb.courses/courses/mlops-course");
var HF = link("Hugging Face NLP course", "https://huggingface.co/learn/nlp-course/chapter1/1");
var KARPATHY = link("Zero to Hero \xB7 karpathy.ai", "https://karpathy.ai/zero-to-hero.html");
var ENGINEERING_SUBJECTS = [
  {
    id: "ae-ship",
    tier: 4,
    name: "Ship a model \u2014 FastAPI and Docker",
    source: "Roadmap step 6",
    track: "ai",
    blurb: "A model that only runs on your laptop is not a product. Put one behind an API and in a container.",
    milestones: [
      { id: "ae-fastapi-1", title: "FastAPI tutorial \u2014 first steps, path and query parameters, request bodies with Pydantic, async", proof: "implement", mandatory: true, estMinutes: 180, link: FASTAPI },
      { id: "ae-fastapi-2", title: "Serve a Course 1 model behind FastAPI \u2014 a /predict endpoint, validation, clear errors", proof: "project", mandatory: true, estMinutes: 150, link: FASTAPI },
      { id: "ae-docker", title: "Docker \u2014 a Dockerfile for your API, build, run, then compose", proof: "implement", mandatory: true, estMinutes: 180, link: link("Docker: Get started", "https://docs.docker.com/get-started/") }
    ]
  },
  {
    id: "ae-agents",
    tier: 4,
    name: "Agents with LangGraph, safely",
    source: "Roadmap step 5",
    track: "ai",
    blurb: "Stateful agents with memory and a human in the loop, and the attacks every agent has to survive.",
    milestones: [
      { id: "ae-lg-1", title: "Introduction to LangGraph, first half \u2014 state, graphs, conditional edges, memory", proof: "implement", mandatory: true, estMinutes: 270, link: LANGGRAPH },
      { id: "ae-lg-2", title: "Introduction to LangGraph, second half \u2014 human-in-the-loop, multi-agent, long-term memory", proof: "project", mandatory: true, estMinutes: 270, link: LANGGRAPH },
      { id: "ae-guard", title: "Guardrails and prompt injection \u2014 the OWASP Top 10 for LLM apps, then defend your agent", proof: "implement", mandatory: true, estMinutes: 120, link: link("OWASP Top 10 for LLM apps", "https://owasp.org/www-project-top-10-for-large-language-model-applications/") }
    ]
  },
  {
    id: "ae-prompt",
    tier: 4,
    name: "Prompting Claude, hands-on",
    source: "Roadmap step 4",
    track: "ai",
    blurb: "Anthropic\u2019s own interactive course: clear prompts, structured output, chaining and testing.",
    milestones: [
      { id: "ae-anthropic", title: "Anthropic\u2019s interactive prompt engineering tutorial \u2014 every chapter with its exercises", proof: "exercise", mandatory: true, estMinutes: 210, link: link("Anthropic tutorial on GitHub", "https://github.com/anthropics/prompt-eng-interactive-tutorial") }
    ]
  },
  {
    id: "ae-mlops",
    tier: 4,
    name: "MLOps, monitoring and a deployed capstone",
    source: "Roadmap step 6",
    track: "ai",
    blurb: "Track experiments, evaluate before you ship, watch it in production, and put one real app online.",
    milestones: [
      { id: "ae-wandb-1", title: "Weights & Biases MLOps course, first half \u2014 experiment tracking, model registry", proof: "notes", mandatory: true, estMinutes: 240, link: WANDB },
      { id: "ae-wandb-2", title: "Weights & Biases MLOps course, second half \u2014 evaluation, CI/CD for models, monitoring", proof: "implement", mandatory: true, estMinutes: 240, link: WANDB },
      { id: "ae-observe", title: "LLM observability \u2014 trace a RAG app: latency, token cost and failures per request", proof: "implement", mandatory: true, estMinutes: 150, link: link("Langfuse docs", "https://langfuse.com/docs") },
      { id: "ae-capstone-1", title: "Capstone, part 1 \u2014 a RAG app over your own documents, behind FastAPI, in Docker", proof: "project", mandatory: true, estMinutes: 240 },
      { id: "ae-capstone-2", title: "Capstone, part 2 \u2014 tracing, a small evaluation set, deployed on a free tier, README with numbers", proof: "project", mandatory: true, estMinutes: 240 }
    ]
  },
  {
    id: "ae-hf",
    tier: 4,
    name: "Hugging Face and fine-tuning",
    source: "Roadmap step 3",
    track: "ai",
    blurb: "Optional since 5 Dec 2026: it does not fit before the 28 Feb target and the switch does not depend on it, so it waits until after. The library every transformer job uses, and fine-tuning that fits a free GPU.",
    milestones: [
      { id: "ae-hf-1", title: "Hugging Face course chapters 1\u20132 \u2014 pipelines, models and tokenizers", proof: "notes", mandatory: false, estMinutes: 240, link: HF },
      { id: "ae-hf-2", title: "Hugging Face course chapters 3\u20134 \u2014 fine-tune a pretrained model, share it on the Hub", proof: "implement", mandatory: false, estMinutes: 240, link: HF },
      { id: "ae-lora", title: "LoRA and QLoRA with PEFT \u2014 fine-tune a small model on your own data", proof: "project", mandatory: false, estMinutes: 180, link: link("Hugging Face PEFT docs", "https://huggingface.co/docs/peft/index") }
    ]
  },
  {
    id: "ae-karpathy",
    tier: 4,
    name: "Neural Networks: Zero to Hero",
    source: "Roadmap step 3 \xB7 Andrej Karpathy",
    track: "ai",
    blurb: "Optional since 5 Dec 2026: it does not fit before the 28 Feb target and the switch does not depend on it, so it waits until after. Backprop, a language model and a GPT, built from scratch in Python. The understanding most practitioners skip.",
    milestones: [
      { id: "ae-kp-1", title: "Lecture 1 \u2014 micrograd: backpropagation from scratch", proof: "implement", mandatory: false, estMinutes: 180, link: KARPATHY },
      { id: "ae-kp-2", title: "Lecture 2 \u2014 makemore, part 1: a bigram language model", proof: "implement", mandatory: false, estMinutes: 180, link: KARPATHY },
      { id: "ae-kp-3", title: "Lecture 3 \u2014 makemore, part 2: an MLP", proof: "implement", mandatory: false, estMinutes: 180, link: KARPATHY },
      { id: "ae-kp-4", title: "Lecture 4 \u2014 makemore, part 3: activations, gradients, BatchNorm", proof: "implement", mandatory: false, estMinutes: 180, link: KARPATHY },
      { id: "ae-kp-5", title: "Lecture 5 \u2014 makemore, part 4: backprop by hand", proof: "implement", mandatory: false, estMinutes: 180, link: KARPATHY },
      { id: "ae-kp-6", title: "Lecture 6 \u2014 makemore, part 5: a WaveNet", proof: "implement", mandatory: false, estMinutes: 150, link: KARPATHY },
      { id: "ae-kp-7", title: "Lecture 7 \u2014 build GPT from scratch, in code", proof: "project", mandatory: false, estMinutes: 240, link: KARPATHY },
      { id: "ae-kp-8", title: "Lecture 8 \u2014 build the GPT tokenizer", proof: "implement", mandatory: false, estMinutes: 210, link: KARPATHY },
      { id: "ae-kp-9", title: "Lecture 9 \u2014 reproduce GPT-2 (124M)", proof: "project", mandatory: false, estMinutes: 360, link: KARPATHY }
    ]
  },
  {
    id: "ae-extra",
    tier: 4,
    name: "Second passes (optional)",
    source: "Roadmap steps 1\u20133",
    track: "ai",
    blurb: "Free courses the roadmap names for ground Course 1 already covers. Open one only when a topic did not land.",
    milestones: [
      { id: "ae-kaggle", title: "Kaggle Learn \u2014 Python, Pandas, Intro to ML, Intermediate ML (the roadmap quotes 20\u201325 h)", proof: "exercise", mandatory: false, estMinutes: 1350, link: link("Kaggle Learn", "https://www.kaggle.com/learn") },
      { id: "ae-fastai", title: "fast.ai Practical Deep Learning, lessons 1\u20138 (the roadmap quotes 30\u201340 h)", proof: "implement", mandatory: false, estMinutes: 2100, link: link("fast.ai course", "https://course.fast.ai/") },
      { id: "ae-git", title: "Pro Git, chapters 1\u20133 and 5 \u2014 branching, rebasing, team workflows (the roadmap quotes 4\u20136 h)", proof: "notes", mandatory: false, estMinutes: 300, link: link("Pro Git book", "https://git-scm.com/book/en/v2") }
    ]
  }
];

// src/data/foundation/coach-alpha.ts
var ALPHA_COACH = {
  "al-basics": {
    doThis: "Run these lectures at 1.5x\u20132x and type every example. Create one public alpha-java-dsa repo today and commit each chapter\u2019s code into its own folder.",
    why: "You already write C and Python, so the ideas are known; what is new is Java syntax. Speed through it and save the hours for the DSA chapters, where interviews are decided.",
    harder: "Solve every practice question in the chapter without looking at the solution first. If one takes more than 20 minutes, mark it for Sunday.",
    proof: "Repo created \xB7 chapter folder committed \xB7 questions solved"
  },
  "al-loops": {
    doThis: "Do every pattern problem by hand on paper first \u2014 rows, columns, what prints at (i, j) \u2014 then code it.",
    why: "Pattern problems are not asked in SDE interviews, but they train exactly the nested-loop index reasoning that matrix and DP problems need later.",
    harder: "Write the butterfly and rhombus patterns with one function that takes n, no copy-paste between halves.",
    proof: "All patterns committed \xB7 one function per pattern"
  },
  "al-arrays": {
    doThis: "For every array problem, say the brute force first, then the better approach, then the time and space complexity \u2014 out loud, before coding.",
    why: "Arrays, searching and sorting are the base of most SDE-1 coding rounds, and interviewers score the reasoning, not only the final code.",
    harder: "Implement binary search from memory three ways: iterative, recursive, and lower-bound. Then solve LeetCode 704 and 35.",
    proof: "Sorting algorithms written from memory \xB7 binary search variants committed"
  },
  "al-2d-strings": {
    doThis: "Dry-run every 2D problem on a 3x3 grid on paper before coding \u2014 spiral order and boundary traversal especially.",
    why: "Matrix traversal and string manipulation are where off-by-one errors cost the most time in a timed round.",
    harder: "Learn why String is immutable and when StringBuilder matters; explain it in two sentences.",
    proof: "Spiral matrix and string problems committed \xB7 StringBuilder note written"
  },
  "al-recursion": {
    doThis: "Draw the recursion tree for every problem before writing code: base case, the work at each call, what returns.",
    why: "Trees, backtracking, merge sort and DP are all recursion underneath; candidates who cannot draw the call tree usually stall later in the course.",
    harder: "Write merge sort and quick sort from a blank file without notes, and state their time and space complexity.",
    proof: "Recursion trees drawn \xB7 merge sort and quick sort from memory"
  },
  "al-techniques": {
    doThis: "After every problem from here on, write its time and space complexity as a comment at the top of the file.",
    why: "Complexity analysis is asked in almost every coding round; making it a habit now costs nothing later.",
    harder: "For each greedy problem, write one sentence on why the greedy choice is safe, or find the counter-example that breaks it.",
    proof: "Complexity comment on every file \xB7 greedy proofs written"
  },
  "al-oop": {
    doThis: "Model one real thing from your work \u2014 a test runner, a job queue \u2014 as Java classes using inheritance and an interface.",
    why: "OOP concepts come up in low-level design and Java interviews, and a model of something you know is easier to explain than a textbook Animal class.",
    harder: "Explain the difference between an abstract class and an interface, and when you would choose each.",
    proof: "One small class model committed \xB7 the two-sentence answer written"
  },
  "al-linear": {
    doThis: "Implement each structure by hand first \u2014 your own linked list, stack and queue \u2014 and only then use the collections version.",
    why: "Linked-list pointer problems and stack or queue design questions are common in SDE-1 loops, and they test whether you understand the structure, not the library.",
    harder: "Reverse a linked list iteratively and recursively from memory; then do LeetCode 206, 21 and 141.",
    proof: "Own LinkedList, Stack and Queue classes committed"
  },
  "al-trees": {
    doThis: "Write every traversal recursively and iteratively, and solve each tree question by asking what the function returns for a single node.",
    why: 'Tree questions appear often in SDE interviews, and "what does this return for one node" is the reasoning that cracks most of them.',
    harder: "Do LeetCode 104, 543 and 236 (height, diameter, LCA) after this chapter, timed at 25 minutes each.",
    proof: "Traversals both ways \xB7 three LeetCode tree problems logged"
  },
  "al-advanced": {
    doThis: "For every graph problem, first write down whether it is BFS, DFS, shortest path or MST, and why \u2014 before coding.",
    why: "Hash maps show up inside a large share of interview solutions, and graph problems are where pattern recognition matters most.",
    harder: "Implement Dijkstra with a PriorityQueue from memory and state its complexity. Then do LeetCode 200 and 207.",
    proof: "HashMap, Trie and graph implementations committed \xB7 two graph problems logged"
  },
  "al-dp": {
    doThis: "For each DP problem, write the recursive solution first, then add memoization, then convert to tabulation \u2014 three versions, one file.",
    why: "Dynamic programming is the topic candidates fear most; the recursion \u2192 memo \u2192 table progression is the method that makes it repeatable.",
    harder: "State the DP state and transition in one line before coding. Then do LeetCode 70, 198 and 1143.",
    proof: "Three versions per DP problem committed \xB7 three LeetCode DP problems logged"
  }
};

// src/data/foundation/coach-engineering.ts
var ENGINEERING_COACH = {
  "ae-ship": {
    doThis: "Type the tutorial, do not read it: one repo, one commit per section. Then wrap a model from Course 1 in a /predict endpoint and give it a Dockerfile.",
    why: "The roadmap you shared calls deployment the line between AI engineers and data scientists; FastAPI and Docker are the tools it names for it.",
    harder: "Add a health check, request logging and a 100-request load test; write the p95 latency in the README.",
    proof: "Repo with the API, the Dockerfile and a README showing a curl call and its response"
  },
  "ae-agents": {
    doThis: "Build each module\u2019s graph yourself before you look at the solution, and keep growing one agent through the whole course.",
    why: "The roadmap names LangGraph as the framework to learn deeply for stateful, multi-step agents; prompt injection is a known attack on any agent that reads untrusted text (general advice).",
    harder: "Attack your own agent with five injections from the OWASP list and log which ones got through and how you stopped them.",
    proof: "One agent repo: graph diagram, memory, a human-approval step and an injection test log"
  },
  "ae-prompt": {
    doThis: "Do every exercise in the notebooks, not just the reading. It needs an Anthropic API key, which is paid per use.",
    why: "Clear prompts, structured output and testing prompts are a baseline for any LLM role (general advice); this is Anthropic\u2019s own hands-on course.",
    harder: "Write ten test cases for one prompt and measure how many outputs pass, before and after you improve it.",
    proof: "Completed notebooks \xB7 one prompt with a ten-case test sheet and both pass rates"
  },
  "ae-mlops": {
    doThis: "Log every run of your capstone to Weights & Biases from the first day, and build the capstone in a public repo.",
    why: "The roadmap\u2019s last step: tracking, evaluation and monitoring are what keeps an AI system working after it ships.",
    harder: "Add a GitHub Actions workflow that runs your evaluation set on every push and fails below a score you set.",
    proof: "A live capstone URL \xB7 the W&B project \xB7 traces \xB7 a README with latency, cost per request and the eval score"
  },
  "ae-hf": {
    doThis: "Run every notebook on a free GPU (Colab or Kaggle) and push your fine-tuned model to the Hugging Face Hub with a model card.",
    why: "Hugging Face is where open models, datasets and fine-tuning live; LoRA makes fine-tuning fit a free GPU (general advice).",
    harder: "Fine-tune the same small task twice, full and with LoRA, and compare time, memory and score in a table.",
    proof: "A model on the Hub with a model card \xB7 a LoRA notebook with the comparison table"
  },
  "ae-karpathy": {
    doThis: "Watch with an empty file open and type every line; pause until your loss matches his. One lecture per sitting, a page of notes after.",
    why: "The roadmap says this series gives an understanding of transformers that most practitioners never build; it is the closest free path to how models are made.",
    harder: "Before he writes a backward pass, derive it on paper, then check yours against his.",
    proof: "Your own micrograd and GPT repos, trained, each with a loss plot"
  }
};

// src/data/foundation/coach.ts
var COACH = {
  ...ALPHA_COACH,
  ...ENGINEERING_COACH,
  /* ---- Course 1 — Apna College Prime AI/ML ---- */
  "ap-python": {
    doThis: "Run these parts at 1.5x and type every example into one notebook per part. Push it to a public apna-ai-ml repo the same night.",
    why: "You already write Python at work, so the lectures alone add little. What they can add is speed \u2014 and a public commit trail is proof a recruiter can actually open.",
    harder: "After each part, solve two small problems in Python from memory: comprehensions, generators, *args/**kwargs, a decorator.",
    proof: "Notebook committed \xB7 two problems solved without looking anything up"
  },
  "ap-data": {
    doThis: "Pick one public dataset (Kaggle is fine \u2014 never company data) and use it in every module instead of the toy examples.",
    why: "AI-engineer screens often include SQL and Pandas, and GROUP BY, joins and window functions are where candidates stall.",
    harder: "For every Pandas operation, write the SQL that does the same thing. Close SQL Part 2 with ten LeetCode SQL 50 problems.",
    proof: "One notebook analysing one dataset end to end \xB7 ten SQL problems logged"
  },
  "ap-math": {
    doThis: "One page of notes per module: the formula, and one line on where it shows up in ML. Nothing more.",
    why: "Interviews ask you to explain gradient descent, softmax and dot-product attention in words, not to derive proofs. Intuition is the bar.",
    harder: "Implement gradient descent for linear regression in plain NumPy \u2014 no sklearn \u2014 and plot the loss going down.",
    proof: "Three one-page sheets \xB7 a NumPy gradient-descent notebook"
  },
  "ap-ml": {
    doThis: "For every algorithm, fit it with sklearn, then write the short version yourself \u2014 module 29 shows how. Treat CreditWise and SmartCart as portfolio projects, not exercises.",
    why: "Bias\u2013variance, overfitting and precision-versus-recall are standard ML-round questions, and the two minor projects are your first AI lines on a resume.",
    harder: "Give each minor project a README: problem, data, metric, result, what you would do next. Serve one behind a FastAPI endpoint.",
    proof: "Two project repos with READMEs \xB7 one model behind an endpoint"
  },
  "ap-tools": {
    doThis: "Clear this in one sitting \u2014 you use Git every day. Put the saved time into the next ML module.",
    why: "This is review for you. The only gaps worth closing are rebase, cherry-pick and resolving conflicts without fear.",
    harder: "Write a GitHub profile README that links your course repos. It is the first thing a recruiter clicks.",
    proof: "Profile README live"
  },
  "ap-dl": {
    doThis: "Write the training loop yourself every time \u2014 forward, loss, backward, step. Never run the course cell as-is.",
    why: "This is the largest block of Course 1 and the base for transformers in Course 2. Interview depth here is backprop, overfitting and choosing an architecture.",
    harder: "For the Text Summarizer, compare two approaches and report ROUGE for both. A number you measured beats an adjective.",
    proof: "Your own training-loop notebook \xB7 Text Summarizer repo with a metric"
  },
  "ap-apps": {
    doThis: "Build every example as an API, not a notebook. Start from your Flask background, then rewrite one in FastAPI.",
    why: "AI-engineer roles hire for shipping LLM features behind an API \u2014 structured output, retries, cost and latency. This is the most job-shaped module in Course 1.",
    harder: "Log token count and latency for every call, and add a retry with backoff. Mention both in the README.",
    proof: "One deployed LLM endpoint with a README"
  },
  "ap-projects": {
    doThis: "Finish all four, then polish one \u2014 the AI Resume ATS \u2014 into your flagship: deployed, README with screenshots, a two-minute demo video.",
    why: "One shipped project you can explain carries more weight in an interview than a list of courses, and the ATS project is the closest to AI-engineer work.",
    harder: "Write a five-minute explanation for each: problem, design, tradeoffs, what broke, what you would change. Say it out loud once.",
    proof: "Four repos \xB7 one deployed flagship \xB7 a written walkthrough for each"
  },
  /* ---- Course 2 — Five Minute Engineering ---- */
  "fm-nlp": {
    doThis: "Implement tokenisation, TF-IDF and cosine similarity by hand once, then switch to the libraries.",
    why: "Similarity search is the base of every RAG system later in this course. Doing it by hand once makes the libraries legible.",
    harder: "Build a tiny search over your own notes with TF-IDF, then swap in embeddings and compare results on the same ten queries.",
    proof: "A notebook comparing TF-IDF and embedding search side by side"
  },
  "fm-transformers": {
    doThis: "Read the actual paper alongside the videos, and build the Nano LLM yourself \u2014 every line typed.",
    why: '"Explain self-attention" and "why multi-head" are among the most common AI-engineer theory questions. Having built it is what makes the answer fluent.',
    harder: "Draw Q/K/V attention on paper from memory, then explain it out loud in two minutes.",
    proof: "A Nano LLM repo that trains and generates \xB7 a one-page attention sheet"
  },
  "fm-prompt": {
    doThis: "Keep every prompt in a versioned file next to the input and the output it produced.",
    why: "Prompting is judged as engineering now \u2014 reproducible, evaluated, versioned. That is the gap between a demo and a product.",
    harder: "Write a ten-case evaluation set for one prompt and score two versions of it.",
    proof: "A prompts folder with versions \xB7 an eval score comparing two of them"
  },
  "fm-rag": {
    doThis: "Build RAG over a real document set \u2014 the public 3GPP specs from your own domain are ideal \u2014 and measure retrieval, not just answers.",
    why: "RAG is a staple of AI system-design rounds, and interviewers push on chunking, retrieval quality and hallucination \u2014 exactly where demos stay vague.",
    harder: "Try three chunk sizes and report recall@5 for each. Add a reranker and show the difference.",
    proof: "A RAG repo with a results table \xB7 faithfulness checked on 20 questions"
  },
  "fm-langchain": {
    doThis: "Build one small pipeline twice \u2014 once with LangChain, once with direct API calls \u2014 and note what each costs you.",
    why: "Teams want someone who can use a framework and also knows when not to. Having done both is the honest answer.",
    harder: "Write LCEL chains with structured output and a fallback when parsing fails.",
    proof: "Two implementations of one pipeline \xB7 a short comparison in the README"
  },
  "fm-agents": {
    doThis: "Build one agent that does real work: read a log file, find the errors, write a summary. Tools first, then memory, then multiple agents.",
    why: "Agents and MCP are where AI-engineer work is moving. A working agent with clear tool boundaries is a strong portfolio piece \u2014 and log triage is your daily job.",
    harder: "Add guardrails \u2014 a step limit, tool-input validation, a cost cap \u2014 and log every tool call.",
    proof: "An agent repo with a demo run and its tool-call log"
  },
  /* ---- Practice — after both courses ---- */
  "cs-c": {
    doThis: "Write every program from a blank file, compile with -Wall -Wextra, and run it under valgrind.",
    why: "C is your working language at Parallel Wireless, and pointer and memory questions are where systems interviews start.",
    harder: "Implement your own strlen, memcpy and a dynamic array that grows.",
    proof: "Programs in a repo \xB7 valgrind clean"
  },
  "cs-cpp": {
    doThis: "Move your DSA solutions to C++ and the STL now \u2014 that is where fluency comes from.",
    why: "STL fluency saves minutes in every timed round, and the rule of three/five and virtual dispatch are standard C++ questions.",
    harder: "Implement a minimal unique_ptr and a vector with move semantics.",
    proof: "An STL cheat sheet written from memory \xB7 both implementations"
  },
  "cs-lb": {
    doThis: "Three to five problems a day, smallest first. Write the approach in one line before you write code.",
    why: "Logic building is the reflex DSA rounds test: turning a problem into steps, fast.",
    harder: "Time every problem. Anything over 20 minutes goes on the Sunday re-solve list.",
    proof: "Problems logged with time and pattern"
  },
  "cs-dsa": {
    doThis: "Log every problem in the DSA tab with its pattern, and re-solve one older problem cold each week.",
    why: "DSA is the highest-weight item in SDE loops at Amazon, Google and Microsoft, and recognising the pattern transfers further than raw problem count.",
    harder: "Explain each solution out loud as if to an interviewer: brute force, then optimised, then complexity.",
    proof: "Every pattern with at least three clean solves"
  },
  "cs-lsp": {
    doThis: "Write each system-call program yourself and trace it with strace.",
    why: "You work on telecom systems. Processes, threads, IPC and sockets set you apart from AI candidates who only know Python.",
    harder: "Build a multi-threaded TCP server that handles concurrent clients and shuts down cleanly.",
    proof: "A TCP server repo \xB7 strace notes"
  }
};
function coachFor(subjectId) {
  return COACH[subjectId];
}

// src/data/foundation/index.ts
var FOUNDATION_SUBJECTS = [
  ...ALPHA_SUBJECTS,
  ...APNA_SUBJECTS,
  ...FIVEME_SUBJECTS,
  ...ENGINEERING_SUBJECTS,
  ...CORE_SUBJECTS
];
var TIER_LABEL = {
  0: "DSA track \xB7 Apna Alpha (Java)",
  1: "Course 1 \xB7 Apna College Prime AI/ML",
  2: "Course 2 \xB7 Five Minute Engineering",
  3: "Practice \xB7 PPA \xB7 LB \xB7 DSA \xB7 LSP",
  4: "Course 3 \xB7 AI Engineering (your roadmap)"
};
var TIER_SHORT = {
  0: "DSA \xB7 Alpha",
  1: "Course 1 \xB7 Apna",
  2: "Course 2 \xB7 5ME",
  3: "Practice",
  4: "Course 3 \xB7 AI Eng"
};
var SEQUENTIAL_TIERS = /* @__PURE__ */ new Set([0, 1, 2, 4]);
var DSA_TIERS = [0];
var AI_TIERS = [1, 2, 4, 3];
var COURSE_ORDER = [...AI_TIERS, ...DSA_TIERS];
var streamOf = (tier) => tier === 0 ? "dsa" : "ai";
var MANDATORY_MILESTONE_COUNT = FOUNDATION_SUBJECTS.reduce(
  (sum, s) => sum + s.milestones.filter((m) => m.mandatory).length,
  0
);
var TOTAL_MILESTONE_COUNT = FOUNDATION_SUBJECTS.reduce(
  (sum, s) => sum + s.milestones.length,
  0
);
var MANDATORY_HOURS = Math.round(
  FOUNDATION_SUBJECTS.reduce(
    (n, s) => n + s.milestones.filter((m) => m.mandatory).reduce((x, m) => x + m.estMinutes, 0),
    0
  ) / 60
);

// src/engine/day-settings.ts
function dayTypeOf(iso2) {
  const dow = weekdayOf(iso2);
  return dow === 6 ? "saturday" : dow === 0 ? "sunday" : "weekday";
}
function kickoffOn(state, iso2) {
  const k = state.program.kickoff;
  return k?.date === iso2 && !weekdayRestart(iso2) ? k : void 0;
}
function dayTypeFor(state, iso2) {
  return kickoffOn(state, iso2) ? "kickoff" : dayTypeOf(iso2);
}
function apnaOpen(state) {
  return FOUNDATION_SUBJECTS.some((s) => s.tier === 1 && s.milestones.some((m) => m.mandatory && !state.foundation[m.id]));
}
function scheduleSettingsFor(state, iso2) {
  const k = kickoffOn(state, iso2);
  return {
    ...state.settings,
    storiesActive: iso2 >= state.settings.storiesFrom,
    apnaOpen: apnaOpen(state),
    // A Saturday restart wakes into Sunday's late morning; a Sunday one into Monday's run.
    ...k ? { kickoffFrom: k.from, kickoffNextWake: weekdayOf(iso2) === 6 ? state.settings.weekendWakeTime : state.settings.wakeTime } : {}
  };
}

// src/engine/schedule.ts
function resolveTime(ref, settings) {
  if (HHMM3.test(ref)) return ref;
  const match = /^([A-Za-z0-9]+)([+-]\d+)?$/.exec(ref);
  if (!match) return "00:00";
  const key = match[1];
  const isTime = (v) => typeof v === "string" && HHMM3.test(v);
  const raw = settings[key];
  const fallback = key === "kickoffFrom" || key === "kickoffNextWake" || key === "storiesActive" || key === "apnaOpen" ? void 0 : DEFAULT_SETTINGS[key];
  const base = isTime(raw) ? raw : isTime(fallback) ? fallback : "00:00";
  return toHHMM(toMinutes(base) + Number(match[2] ?? 0));
}
function conditionHolds(when, exercise, settings) {
  if (when !== void 0 && typeof when !== "string") return when.every((c) => conditionHolds(c, exercise, settings));
  switch (when) {
    case "kick-long":
    case "kick-short":
    case "kick-early":
    case "kick-late": {
      const from = toMinutes(settings.kickoffFrom ?? settings.studyBlock1Start);
      const late = from >= toMinutes(settings.dinnerStart);
      const long = !late && from + 180 <= toMinutes(settings.dinnerStart);
      if (when === "kick-late") return late;
      if (when === "kick-early") return !late;
      return when === "kick-long" ? long : !long && !late;
    }
    case void 0:
      return true;
    // The run is in the morning unless the day moved it to the evening or rests.
    case "run":
      return exercise === "morning";
    case "rest":
      return exercise === "rest";
    case "evening":
      return exercise === "evening";
    case "noevening":
      return exercise !== "evening";
    // The weekday 19:45 session is Apna's while Course 1 is open, system design after.
    case "apna":
      return settings.apnaOpen !== false;
    case "noapna":
      return settings.apnaOpen === false;
    case "stories":
      return settings.storiesActive === true;
    case "nostories":
      return settings.storiesActive !== true;
    case "block3":
      return settings.studyBlock3Enabled;
    case "noblock3":
      return !settings.studyBlock3Enabled;
    case "freelance":
      return settings.freelanceEnabled;
    case "nofreelance":
      return !settings.freelanceEnabled;
  }
}
function daySlots(settings, dayType, exercise = "morning", mode = "prep") {
  const slots = ROUTINES[dayType].filter((e) => conditionHolds(e.when, exercise, settings)).map((e) => {
    const start = resolveTime(e.start, settings);
    const end = resolveTime(e.end, settings);
    const capacity = e.study === "office" ? Math.round(settings.officeStudyHours * 60) : e.study && e.study !== "review" ? blockMinutes(start, end) : 0;
    const label = mode === "general" && e.general ? e.general : e.label;
    return { id: e.id, label, kind: e.kind, study: e.study, start, end, capacity, items: [], used: 0, note: e.note };
  });
  return slots.filter((x) => x.kind === "sleep" || blockMinutes(x.start, x.end) > 0);
}
function studyCapacity(settings, dayType, exercise = "morning") {
  return daySlots(settings, dayType, exercise).filter((s) => s.capacity > 0 && s.study !== "office").reduce((n, s) => n + s.capacity, 0);
}
function roleCapacity(settings, dayType, role, exercise = "morning") {
  return daySlots(settings, dayType, exercise).filter((s) => s.study === role).reduce((n, s) => n + s.capacity, 0);
}
var PLACEMENT = {
  amazon: ["deep", "sheet", "dsa", "course", "light", "lecture"],
  revision: ["deep", "sheet", "dsa", "course", "light", "lecture"],
  lecture: ["lecture"],
  course: ["lecture", "course", "office", "deep", "light"],
  build: ["deep", "course", "light", "lecture"],
  dsa: ["dsa", "deep", "course", "lecture"],
  ai: ["deep", "course", "light", "lecture"],
  recall: ["deep", "course", "light", "lecture"],
  alpha: ["lecture", "dsa", "light", "deep"],
  design: ["design"],
  story: ["stories"],
  // The sheet's own block first; once Alpha is done it also takes the Java DSA blocks.
  sheet: ["sheet", "lecture", "dsa", "light"]
};
function trackRoles(track, dayType) {
  const aiGetsLecture = dayType === "saturday" || dayType === "sunday";
  if (track === "ai") return aiGetsLecture ? ["deep", "course", "lecture"] : ["deep", "course"];
  return aiGetsLecture ? ["dsa", "light"] : ["lecture", "dsa", "light"];
}
var uniq = (roles) => roles.filter((r, i) => roles.indexOf(r) === i);
function placementFor(kind, dayType) {
  if (kind === "ai" || kind === "recall") return uniq([...trackRoles("ai", dayType), "light"]);
  if (kind === "alpha") return uniq([...trackRoles("dsa", dayType), "lecture", "deep"]);
  return PLACEMENT[kind];
}
var MIN_PIECE_MINUTES = 20;
function buildSchedule(settings, items, dayType, exercise = "morning", mode = "prep", edit) {
  const slots = applyDayEdit(daySlots(settings, dayType, exercise, mode), edit);
  const placeable = placePinned(slots, items, edit);
  const overflow = [];
  const ordered = [...placeable.filter((i) => i.kind === "lecture"), ...placeable.filter((i) => i.kind !== "lecture")];
  for (const item of ordered) {
    const order = placementFor(item.kind, dayType).flatMap((role) => slots.filter((x) => x.study === role && x.capacity > 0));
    let remaining = item.minutes;
    const pieces = [];
    for (const slot of order) {
      if (remaining <= 0) break;
      let take = Math.min(slot.capacity - slot.used, remaining);
      if (take <= 0 || take < MIN_PIECE_MINUTES && take < remaining) continue;
      if (remaining - take > 0 && remaining - take < MIN_PIECE_MINUTES) take = remaining;
      pieces.push({ slot, minutes: take });
      slot.used += take;
      remaining -= take;
    }
    const split = pieces.length > 1 || remaining > 0;
    for (const { slot, minutes } of pieces) slot.items.push({ ...item, minutes, totalMinutes: item.minutes, partial: split });
    if (remaining > 0) overflow.push({ ...item, minutes: remaining, totalMinutes: item.minutes, partial: true });
  }
  return {
    dayType,
    slots,
    totalPlanned: slots.reduce((n, x) => n + x.used, 0),
    totalCapacity: slots.reduce((n, x) => n + x.capacity, 0),
    overflow
  };
}
function weekdaySleepHours(settings) {
  const end = settings.studyBlock3Enabled ? settings.studyBlock3End : settings.walkEnd;
  return Math.round(blockMinutes(end, settings.wakeTime) / 60 * 10) / 10;
}

// src/data/fitness.ts
var WARM_UP = {
  id: "warm",
  label: "Home warm-up",
  minutes: 10,
  detail: "March on the spot 1 min \xB7 arm circles 10 each way \xB7 leg swings 10 each leg \xB7 hip circles 10 \xB7 bodyweight squats 12 \xB7 reverse lunges 6 each leg \xB7 high knees 30 s \xB7 butt kicks 30 s."
};
var STRENGTH = {
  id: "strength",
  label: "Strength set",
  minutes: 10,
  detail: "Squats 2\xD715 \xB7 push-ups 2\xD710 (knees or incline if needed) \xB7 glute bridge 2\xD715 \xB7 reverse lunges 2\xD78 each leg."
};
var BELLY_CORE = {
  id: "core",
  label: "Belly + side core",
  minutes: 10,
  detail: "Plank 3\xD740 s \xB7 side plank 2\xD725 s each side \xB7 bicycle crunch 2\xD715 each side \xB7 lying leg raises 2\xD712 \xB7 Russian twist 2\xD720 \xB7 mountain climbers 2\xD730 s. Rest 20 s between moves; add 5 s to every hold each week."
};
var SESSIONS = [
  {
    id: "run-core",
    name: "Run + strength + core",
    kind: "run",
    minutes: 53,
    parts: [
      WARM_UP,
      { id: "run", label: "Easy run", minutes: 20, detail: "Conversational pace. New to running? Run 3 min, walk 1 min, five times." },
      { id: "cool", label: "Walk back", minutes: 3, detail: "The last three minutes at a walk." },
      STRENGTH,
      BELLY_CORE
    ],
    note: "Add two minutes of running each week while it feels easy. Never more than a 10% jump in a week."
  },
  {
    id: "run-easy",
    name: "Easy run + core",
    kind: "run",
    minutes: 50,
    parts: [
      WARM_UP,
      { id: "run", label: "Easy run or run-walk", minutes: 25, detail: "Lighter than yesterday. Legs heavy? Walk briskly instead; it still counts." },
      { id: "stretch", label: "Stretch", minutes: 5, detail: "Calves, hamstrings, quads, hip flexors, 30 s each." },
      BELLY_CORE
    ],
    note: "The easy day is what lets the hard days happen. Do not turn it into a race."
  },
  {
    id: "long-run",
    name: "Long easy run + core",
    kind: "run",
    minutes: 67,
    parts: [
      WARM_UP,
      { id: "run", label: "Long run", minutes: 40, detail: "Slower than a weekday run. Could you talk in full sentences? That is the pace." },
      { id: "cool", label: "Cool-down", minutes: 7, detail: "Walk 3 min, then the four stretches, 40 s each." },
      BELLY_CORE
    ],
    note: "Fuel first: a banana or two dates before you leave. Water after, not during, for runs under an hour."
  },
  {
    id: "recovery",
    name: "Recovery walk + core",
    kind: "walk",
    minutes: 45,
    parts: [
      { id: "walk", label: "Brisk walk", minutes: 25, detail: "Outside, daylight, no agenda." },
      { id: "stretch", label: "Full stretch", minutes: 10, detail: "Every stretch from the week, held a little longer." },
      BELLY_CORE
    ],
    note: "Legs rest today; the core set does not. Let Monday\u2019s run feel fresh."
  }
];
var WEEKLY_SESSION = {
  0: "recovery",
  1: "run-core",
  2: "run-easy",
  3: "run-core",
  4: "run-easy",
  5: "run-core",
  6: "long-run"
};
var FAT_LOSS_NOTE = "Core work strengthens the muscles under the belly; it does not burn the fat on top of it. Fat comes off everywhere at once when you stay in a modest calorie deficit for weeks: the runs, the home workouts, the 5 km walk, enough sleep, protein at dinner and a kitchen that closes after it do more than any abdominal exercise.";
function sessionById(id) {
  return SESSIONS.find((s) => s.id === id);
}

// src/engine/fitness.ts
function exerciseSlotFor(state, date) {
  const override = state.exerciseOverrides[date];
  if (override === "rest") return "rest";
  const dow = weekdayOf(date);
  return override === "evening" && dow >= 1 && dow <= 5 ? "evening" : "morning";
}
function sessionFor(state, date = todayISO()) {
  const slot = exerciseSlotFor(state, date);
  const id = WEEKLY_SESSION[weekdayOf(date)] ?? "run-easy";
  const session = sessionById(id) ?? SESSIONS[0];
  const logged = state.runs.find((r) => r.date === date && r.kind !== "rest") ?? null;
  return { date, session, slot, logged, done: Boolean(logged) };
}
function fitnessWeek(state, today = todayISO()) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, -6 + i)).map((date) => ({
    date,
    logged: state.runs.find((r) => r.date === date && r.kind !== "rest") ?? null,
    planned: sessionById(WEEKLY_SESSION[weekdayOf(date)] ?? "run-easy") ?? SESSIONS[0]
  }));
  const logs = days.map((d) => d.logged).filter((l) => Boolean(l));
  return {
    days,
    sessions: logs.length,
    minutes: logs.reduce((n, l) => n + l.minutes, 0),
    km: Math.round(logs.reduce((n, l) => n + (l.km ?? 0), 0) * 10) / 10
  };
}
function fitnessStreak(state, today = todayISO()) {
  const dates = new Set(state.runs.filter((r) => r.kind !== "rest").map((r) => r.date));
  let streak = 0;
  let cursor = dates.has(today) ? today : addDays(today, -1);
  while (dates.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}
function setExerciseOverride(draft, date, slot) {
  if (slot === "rest" || slot === "evening") draft.exerciseOverrides[date] = slot;
  else delete draft.exerciseOverrides[date];
}

// src/engine/lecture.ts
var INTERVIEW_FOCUS_DAYS = 10;
function lectureActive(state, date) {
  if (!state.settings.parallelLecture) return false;
  const info = programInfo(state, date);
  if (info.phase !== "amazon") return false;
  const interview = state.amazon.interviewDate;
  if (interview) {
    const days = daysBetween(date, interview);
    if (days >= 0 && days <= INTERVIEW_FOCUS_DAYS) return false;
  }
  return true;
}
function openApnaModules(state) {
  const all = APNA_SUBJECTS.flatMap((subject) => subject.milestones.map((milestone) => ({ subject, milestone })));
  const open = all.filter((m) => !state.foundation[m.milestone.id]);
  return [...open.filter((m) => m.milestone.mandatory), ...open.filter((m) => !m.milestone.mandatory)];
}
function lectureMinutes(state, date) {
  if (!lectureActive(state, date)) return 0;
  return roleCapacity(state.settings, dayTypeOf(date), "lecture", exerciseSlotFor(state, date));
}
function lecturePlan(state, date) {
  if (!lectureActive(state, date)) return [];
  const blocks = daySlots(state.settings, dayTypeOf(date), exerciseSlotFor(state, date)).filter(
    (s) => s.study === "lecture" && s.capacity > 0
  );
  const open = openApnaModules(state);
  return blocks.map((block, i) => {
    const next = open[i];
    return next ? { ...next, minutes: Math.min(next.milestone.estMinutes, block.capacity) } : null;
  }).filter((x) => x !== null);
}
function lectureSlotItems(plan) {
  return plan.map((m) => ({
    id: m.milestone.id,
    title: m.milestone.title,
    context: "Apna College",
    minutes: m.minutes,
    kind: "lecture"
  }));
}
function toggleLecture(draft, id, done, date, plannedIds) {
  if (done) draft.foundation[id] = true;
  else delete draft.foundation[id];
  const log = draft.days[date] ??= { planned: plannedIds, completed: [] };
  const set = new Set(log.completed);
  if (done) set.add(id);
  else set.delete(id);
  log.completed = [...set];
}

// src/engine/amazon-plan.ts
var TIERS = ["P0", "P1", "P2", "P3"];
var BREATHING_ROOM = 0.85;
var MAX_REVISIONS = 3;
var INTERVIEW_MODE_DAYS = 10;
var tierRank = (t2) => TIERS.indexOf(t2);
function tierList(xs) {
  if (xs.length <= 1) return xs.join("");
  return `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
}
function reasonFor(item, tier) {
  if (item.asked === 1) return `${tier} \xB7 asked in ${item.src.length} report${item.src.length === 1 ? "" : "s"}`;
  if (item.type === "task") return `${tier} \xB7 ${item.kind} work from the tracker`;
  if (item.f3 && item.f3 >= 60) return `${tier} \xB7 high company-tag frequency (${Math.round(item.f3)})`;
  if (item.asked === 2) return `${tier} \xB7 asked in 2022`;
  if (item.phase === 2) return `${tier} \xB7 core pattern`;
  if (item.phase === 1) return `${tier} \xB7 basics${tier === "P3" ? ", topic marked solid" : ""}`;
  return `${tier} \xB7 ${item.slot === "night" ? "night-block extra" : "curriculum"}`;
}
function prepCapacity(state, date) {
  const type = dayTypeOf(date);
  const exercise = exerciseSlotFor(state, date);
  const settings = { ...state.settings, storiesActive: date >= state.settings.storiesFrom };
  const own = roleCapacity(settings, type, "design", exercise) + roleCapacity(settings, type, "stories", exercise);
  return studyCapacity(settings, type, exercise) - lectureMinutes(state, date) - own;
}
function dailyBudget(state, date) {
  return Math.round(prepCapacity(state, date) * BREATHING_ROOM);
}
function buildAmazonDay(state, date = todayISO()) {
  const info = programInfo(state, date);
  const done = state.amazon.items;
  const solid = solidDays(state.amazon.solidTopics);
  const capacity = prepCapacity(state, date);
  const budget = Math.round(capacity * BREATHING_ROOM);
  const interview = state.amazon.interviewDate ?? null;
  const daysToInterview = interview ? daysBetween(date, interview) : null;
  const interviewMode = daysToInterview !== null && daysToInterview >= 0 && daysToInterview <= INTERVIEW_MODE_DAYS;
  const pool = AMAZON_ITEMS.filter((i) => !done[i.key]).map((item) => ({
    item,
    tier: effectiveTier(item, solid)
  }));
  if (interviewMode) {
    pool.sort(
      (a, b) => b.item.phase - a.item.phase || a.item.day - b.item.day || (a.item.slot === b.item.slot ? 0 : a.item.slot === "core" ? -1 : 1) || a.item.index - b.item.index
    );
  }
  const baseEnd = info.amazon.overrun ? addDays(date, 6) : info.amazon.endsOn;
  const beforeInterview = interview && daysToInterview !== null && daysToInterview >= 1 ? addDays(interview, -1) : null;
  const windowEnd = beforeInterview && beforeInterview < baseEnd ? beforeInterview : baseEnd;
  const daysLeft = Math.max(1, daysBetween(date, windowEnd) + 1);
  let capacityLeft = 0;
  for (let i = 0; i < daysLeft; i += 1) capacityLeft += dailyBudget(state, addDays(date, i));
  const remainingByTier = { P0: 0, P1: 0, P2: 0, P3: 0 };
  for (const p of pool) remainingByTier[p.tier] += p.item.minutes;
  const fits = [];
  let cumulative = 0;
  for (const t2 of TIERS) {
    cumulative += remainingByTier[t2];
    if (t2 === "P0" || cumulative <= capacityLeft) fits.push(t2);
    else break;
  }
  const tierFloor = fits[fits.length - 1] ?? "P0";
  const neededMinutes = fits.reduce((n, t2) => n + remainingByTier[t2], 0);
  const hoursPerDayNeeded = Math.round(neededMinutes / daysLeft / 60 * 10) / 10;
  const shed = TIERS.filter((t2) => !fits.includes(t2));
  const hoursLeft = Math.round(capacityLeft / 60);
  const pace = {
    remainingByTier,
    capacityLeft,
    daysLeft,
    fits,
    hoursPerDayNeeded,
    note: remainingByTier.P0 > capacityLeft ? `The must-do set alone needs ${Math.round(remainingByTier.P0 / 60)}h and ${hoursLeft}h are left in the window. Extend the window or accept that some asked problems will be skipped.` : shed.length === 0 ? "Everything fits. Work in curriculum order; nothing is being shed." : `${tierList(fits)} ${fits.length === 1 ? "fits" : "fit"} in the ${hoursLeft}h left. ${tierList(shed)} ${shed.length === 1 ? "stays" : "stay"} visible as optional and ${shed.length === 1 ? "is" : "are"} added when you run ahead.`
  };
  if (daysToInterview === 0) {
    return {
      date,
      mode: "interview-day",
      capacity,
      budget,
      planned: [],
      plannedIds: [],
      totalMinutes: 0,
      tierFloor,
      pace,
      focus: "Interview day",
      nextUp: [],
      daysToInterview
    };
  }
  const planned = [];
  let used = 0;
  for (const item of revisionsDue(state, date).slice(0, MAX_REVISIONS)) {
    const log = done[item.key];
    const minutes = Math.max(15, Math.round(item.minutes * 0.6));
    planned.push({
      id: `rev:${item.key}`,
      item,
      minutes,
      revision: true,
      tier: "P0",
      reason: `Revision due \xB7 ${log?.outcome === "hint" ? "needed a hint" : log?.outcome === "reviewed" ? "read the solution" : "keep it warm"} on ${formatShort(log?.doneOn ?? date)}`
    });
    used += minutes;
  }
  for (const p of pool) {
    if (tierRank(p.tier) > tierRank(tierFloor)) continue;
    const fitsToday = used + p.item.minutes <= budget;
    const nothingYet = planned.every((x) => x.revision);
    if (!fitsToday && !nothingYet) break;
    planned.push({ id: p.item.key, item: p.item, minutes: p.item.minutes, revision: false, tier: p.tier, reason: reasonFor(p.item, p.tier) });
    used += p.item.minutes;
    if (used >= budget) break;
  }
  if (used < budget / 2) {
    const taken = new Set(planned.map((x) => x.item.key));
    for (const p of pool) {
      if (tierRank(p.tier) <= tierRank(tierFloor) || taken.has(p.item.key)) continue;
      if (used + p.item.minutes > budget) continue;
      planned.push({ id: p.item.key, item: p.item, minutes: p.item.minutes, revision: false, tier: p.tier, reason: `${p.tier} \xB7 below the floor, added because you are ahead` });
      taken.add(p.item.key);
      used += p.item.minutes;
    }
  }
  const plannedKeys = new Set(planned.map((x) => x.item.key));
  const aboveFloor = pool.filter((p) => tierRank(p.tier) <= tierRank(tierFloor) && !plannedKeys.has(p.item.key));
  const nextUp = (aboveFloor.length ? aboveFloor : pool.filter((p) => !plannedKeys.has(p.item.key))).slice(0, 3).map((p) => p.item);
  const lead = planned.find((x) => !x.revision)?.item ?? planned[0]?.item;
  const focus = pool.length === 0 ? "Curriculum complete" : lead ? `Day ${lead.day} \xB7 ${lead.topic}` : "Revision";
  return {
    date,
    mode: pool.length === 0 ? "done" : interviewMode ? "interview" : "curriculum",
    capacity,
    budget,
    planned,
    plannedIds: planned.map((x) => x.id),
    totalMinutes: used,
    tierFloor,
    pace,
    focus,
    nextUp,
    daysToInterview
  };
}

// src/engine/amazon-stats.ts
var count = (ids, done) => ({
  done: ids.filter((id) => done[id]).length,
  total: ids.length
});
function slugOutcome(state, slug) {
  const keys = AMAZON_ITEMS.filter((i) => i.slug === slug).map((i) => i.key);
  const outcomes = keys.map((k) => state.amazon.items[k]?.outcome).filter(Boolean);
  if (outcomes.length === 0) return null;
  if (outcomes.includes("independent")) return "independent";
  if (outcomes.includes("hint")) return "hint";
  return "reviewed";
}
function amazonSummary(state, today = todayISO()) {
  const done = state.amazon.items;
  const solid = solidDays(state.amazon.solidTopics);
  const outcomes = AMAZON_PROBLEM_SLUGS.map((s) => slugOutcome(state, s));
  const askedOutcomes = AMAZON_ASKED_SLUGS.map((s) => slugOutcome(state, s));
  const logs = Object.values(done);
  const passed = logs.filter((l) => l.revisits > 0 && l.outcome === "independent").length;
  const scheduled = logs.filter((l) => l.revisitOn && l.revisitOn > today).length;
  const byPhase = [1, 2, 3].map((phase) => {
    const items = AMAZON_ITEMS.filter((i) => i.phase === phase);
    const finished = items.filter((i) => done[i.key]);
    return {
      phase,
      done: finished.length,
      total: items.length,
      minutesDone: finished.reduce((n, i) => n + i.minutes, 0),
      minutesTotal: items.reduce((n, i) => n + i.minutes, 0)
    };
  });
  const byDay = AMAZON_DAYS.map((d) => {
    const items = AMAZON_ITEMS.filter((i) => i.day === d.n);
    const finished = items.filter((i) => done[i.key]).length;
    return { n: d.n, done: finished, total: items.length, pct: items.length ? Math.round(finished / items.length * 100) : 0 };
  });
  const dates = new Set(logs.map((l) => l.doneOn));
  for (const [date, log] of Object.entries(state.days)) {
    if (log.completed.some((id) => id.startsWith("rev:"))) dates.add(date);
  }
  let streak = 0;
  let cursor = dates.has(today) ? today : addDays(today, -1);
  while (dates.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  const weak = /* @__PURE__ */ new Map();
  for (const i of AMAZON_ITEMS) {
    const o = done[i.key]?.outcome;
    if (o === "hint" || o === "reviewed") weak.set(i.topic, (weak.get(i.topic) ?? 0) + 1);
  }
  const weakTopics = [...weak.entries()].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).map(([t2]) => t2);
  const mockKeys = AMAZON_ITEMS.filter((i) => i.kind === "Mock").map((i) => i.key);
  const learnKeys = AMAZON_ITEMS.filter((i) => i.kind === "Learn").map((i) => i.key);
  const freqDone = AMAZON_FREQ.filter(
    (r) => r.keys ? r.keys.some((k) => done[k]) : r.xkey ? Boolean(state.amazon.extras[r.xkey]) : false
  ).length;
  const counted = AMAZON_ITEMS.filter((i) => effectiveTier(i, solid) !== "P3");
  const minutesTotal = counted.reduce((n, i) => n + i.minutes, 0);
  const minutesDone = counted.filter((i) => done[i.key]).reduce((n, i) => n + i.minutes, 0);
  return {
    problems: {
      total: AMAZON_PROBLEM_SLUGS.length,
      logged: outcomes.filter(Boolean).length,
      independent: outcomes.filter((o) => o === "independent").length,
      hint: outcomes.filter((o) => o === "hint").length,
      reviewed: outcomes.filter((o) => o === "reviewed").length
    },
    asked: {
      total: AMAZON_ASKED_SLUGS.length,
      logged: askedOutcomes.filter(Boolean).length,
      independent: askedOutcomes.filter((o) => o === "independent").length
    },
    revisions: { due: revisionsDue(state, today).length, passed, scheduled },
    lp: count(AMAZON_LP.map((x) => x.id), done),
    resume: count(AMAZON_RESUME.map((x) => x.id), done),
    genai: count(AMAZON_GENAI.map((x) => x.id), done),
    dayof: count(AMAZON_DAYOF.map((x) => x.id), done),
    mocks: count(mockKeys, done),
    learn: count(learnKeys, done),
    freq: { done: freqDone, total: AMAZON_FREQ.length },
    items: { done: AMAZON_ITEMS.filter((i) => done[i.key]).length, total: AMAZON_ITEMS.length },
    minutes: { done: minutesDone, total: minutesTotal },
    byPhase,
    byDay,
    todayCount: logs.filter((l) => l.doneOn === today).length + revisitsOn(state, today),
    streak,
    weakTopics
  };
}
function revisitsOn(state, date) {
  return (state.days[date]?.completed ?? []).filter((id) => id.startsWith("rev:")).length;
}
function amazonLoggedOn(state, date) {
  return Object.entries(state.amazon.items).filter(([, l]) => l.doneOn === date).map(([k]) => AMAZON_ITEMS.find((i) => i.key === k)).filter((i) => Boolean(i));
}

// src/engine/activity.ts
var ACTIVITY_FIELDS = [
  { key: "runKm", label: "Running", short: "run", unit: "km", decimals: 2 },
  { key: "walkKm", label: "Walking", short: "walk", unit: "km", decimals: 2 },
  { key: "steps", label: "Total steps", short: "steps", unit: "steps", decimals: 0 },
  { key: "distanceKm", label: "Total distance", short: "total", unit: "km", decimals: 2 },
  { key: "activeKcal", label: "Calories from moving", short: "active", unit: "kcal", decimals: 0 },
  { key: "totalKcal", label: "Total calories burned", short: "burned", unit: "kcal", decimals: 0 }
];
function activityFor(state, date) {
  return state.activity[date] ?? {};
}
function hasActivity(log) {
  return Boolean(log && Object.keys(log).length > 0);
}
function setActivity(draft, date, key, value) {
  const clean = cleanActivityValue(key, value);
  const log = { ...draft.activity[date] ?? {} };
  if (clean === void 0) delete log[key];
  else log[key] = clean;
  if (Object.keys(log).length) draft.activity[date] = log;
  else delete draft.activity[date];
}
function formatActivity(key, value) {
  const field = ACTIVITY_FIELDS.find((f) => f.key === key);
  if (!field || field.decimals === 0) return Math.round(value).toLocaleString("en-IN");
  return String(Math.round(value * 10) / 10);
}
function activityLine(log) {
  const parts = [];
  if (log.steps) parts.push(`${formatActivity("steps", log.steps)} steps`);
  if (log.distanceKm) parts.push(`${formatActivity("distanceKm", log.distanceKm)} km`);
  if (log.runKm) parts.push(`run ${formatActivity("runKm", log.runKm)} km`);
  if (log.walkKm) parts.push(`walk ${formatActivity("walkKm", log.walkKm)} km`);
  if (log.activeKcal) parts.push(`${formatActivity("activeKcal", log.activeKcal)} active kcal`);
  if (log.totalKcal) parts.push(`${formatActivity("totalKcal", log.totalKcal)} kcal burned`);
  return parts.join(" \xB7 ");
}
function activityWeek(state, walkTargetKm, today = todayISO()) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, -6 + i)).map((date) => ({ date, log: activityFor(state, date) }));
  const totals = { runKm: 0, walkKm: 0, steps: 0, distanceKm: 0, activeKcal: 0, totalKcal: 0 };
  const counts = { runKm: 0, walkKm: 0, steps: 0, distanceKm: 0, activeKcal: 0, totalKcal: 0 };
  for (const { log } of days) {
    for (const f of ACTIVITY_FIELDS) {
      const v = log[f.key];
      if (typeof v === "number") {
        totals[f.key] += v;
        counts[f.key] += 1;
      }
    }
  }
  const round = (n, d) => Math.round(n * 10 ** d) / 10 ** d;
  const averages = Object.fromEntries(
    ACTIVITY_FIELDS.map((f) => [f.key, counts[f.key] ? round(totals[f.key] / counts[f.key], f.decimals === 0 ? 0 : 1) : null])
  );
  for (const f of ACTIVITY_FIELDS) totals[f.key] = round(totals[f.key], f.decimals === 0 ? 0 : 1);
  return {
    days,
    loggedDays: days.filter((d) => hasActivity(d.log)).length,
    totals,
    averages,
    walkTargetDays: days.filter((d) => (d.log.walkKm ?? 0) >= walkTargetKm).length
  };
}
function walkStreak(state, walkTargetKm, today = todayISO()) {
  const hit = (d) => (state.activity[d]?.walkKm ?? 0) >= walkTargetKm;
  let cursor = hit(today) ? today : addDays(today, -1);
  let streak = 0;
  while (hit(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

// src/data/meals.ts
var PROTEIN_DINNERS = [
  { id: "egg-bhurji", name: "Egg bhurji + 2 phulkas", plate: "3-egg bhurji with onion, tomato and capsicum \xB7 2 phulkas \xB7 cucumber salad", proteinG: 24 },
  { id: "paneer-bhurji", name: "Paneer bhurji + 2 phulkas", plate: "100 g paneer bhurji with peas \xB7 2 phulkas \xB7 salad", proteinG: 24 },
  { id: "moong-chilla", name: "Moong dal chilla + hung curd", plate: "2 chillas from about 60 g soaked moong dal \xB7 100 g hung curd dip \xB7 mint chutney", proteinG: 20 },
  { id: "soya-curry", name: "Soya chunk curry + 1 phulka", plate: "40 g dry soya chunks in a tomato-onion curry \xB7 1 phulka \xB7 salad", proteinG: 23 },
  { id: "egg-curry", name: "Egg curry + dal + 1 phulka", plate: "2-egg curry \xB7 1 katori dal \xB7 1 phulka", proteinG: 22 },
  { id: "paneer-tikka", name: "Paneer tikka + dal", plate: "100 g paneer tikka, pan or air-fried \xB7 1 katori dal \xB7 salad", proteinG: 25 },
  { id: "rajma-curd", name: "Rajma or chole + curd", plate: "1 katori rajma or chole \xB7 half katori rice \xB7 1 katori curd", proteinG: 15 },
  { id: "besan-chilla", name: "Besan chilla + curd", plate: "2 chillas from about 60 g besan with vegetables \xB7 1 katori curd", proteinG: 18 }
];
var BY_WEEKDAY = {
  0: "rajma-curd",
  1: "egg-bhurji",
  2: "paneer-bhurji",
  3: "moong-chilla",
  4: "soya-curry",
  5: "egg-curry",
  6: "paneer-tikka"
};
function dinnerById(id) {
  return PROTEIN_DINNERS.find((d) => d.id === id);
}
function dinnerFor(date) {
  return dinnerById(BY_WEEKDAY[weekdayOf(date)] ?? "") ?? PROTEIN_DINNERS[0];
}
var DINNER_SLOT_IDS = /* @__PURE__ */ new Set(["dinner", "sat-dinner", "sun-dinner", "k-dinner"]);
function withDinner(slots, date, walkKm) {
  const d = dinnerFor(date);
  return slots.map((s) => {
    if (DINNER_SLOT_IDS.has(s.id)) {
      return { ...s, label: `Protein dinner \xB7 ${d.name}`, note: `${d.plate}. About ${d.proteinG} g protein (rough estimate). ${s.note}` };
    }
    if (s.kind === "walk" && walkKm) return { ...s, label: s.label.replace(/^(Evening walk|Walk)/, `${walkKm} km walk`) };
    return s;
  });
}

// src/data/places.ts
var PLACES = [
  { id: "baner-hill", name: "Baner Hill", kind: "hill", km: 2, best: "Sunrise or the last hour of light", note: "A short climb with the whole city below; the small Tukai Mata temple sits up top. Good for the Saturday run or a quiet hour alone." },
  { id: "pashan-lake", name: "Pashan Lake", kind: "nature", km: 4, best: "Early morning", note: "Water, trees and birds a few minutes from home. Walk the edge slowly, phone in the pocket." },
  { id: "someshwar", name: "Someshwar Temple, Pashan", kind: "temple", km: 4, best: "Morning or after sunset", note: "An old Shiva temple by the Ram river. Ten quiet minutes here resets the week." },
  { id: "sppu", name: "Pune University campus", kind: "nature", km: 5, best: "Morning walk", note: "Old trees and the heritage main building; one of the greenest walks in the city." },
  { id: "chaturshringi", name: "Chaturshringi Temple", kind: "temple", km: 6, best: "Morning or evening aarti", note: "The hill temple on Senapati Bapat Road; the steps up count as the day\u2019s walk." },
  { id: "vetal-tekdi", name: "Vetal Tekdi", kind: "hill", km: 7, best: "Sunrise or late afternoon", note: "The biggest hill forest inside the city. An hour of trails, better with a friend." },
  { id: "balewadi-high-street", name: "Balewadi High Street", kind: "hangout", km: 3, best: "Evening with friends", note: "Caf\xE9s and restaurants in one strip. Pick paneer or egg dishes, skip the dessert and the cold drinks." },
  { id: "iti-road", name: "ITI Road, Aundh", kind: "hangout", km: 5, best: "Evening with friends", note: "A street of caf\xE9s and food stalls. Walk it end to end and eat one proper meal, not five snacks." },
  { id: "westend", name: "Westend Mall, Aundh", kind: "hangout", km: 5, best: "Evening with friends", note: "A film or a walk around with friends. Eat before or after at a place with a real protein dish." },
  { id: "khadakwasla", name: "Khadakwasla Dam", kind: "ride", km: 22, best: "Late afternoon to sunset", note: "An easy ride to the water. Bhutta and tea by the dam with friends; back before dark." },
  { id: "sinhagad", name: "Sinhagad Fort", kind: "ride", km: 32, best: "Leave by 6 AM", note: "A proper trek with friends for a holiday morning; back by noon and the afternoon block still holds." },
  { id: "mulshi", name: "Mulshi lake", kind: "ride", km: 38, best: "A holiday morning", note: "Through Pirangut to the lake; quiet roads and wide views. Plan it as the whole morning of a holiday." }
];
var SOLO = ["baner-hill", "pashan-lake", "sppu", "someshwar", "vetal-tekdi", "chaturshringi"];
var EVENING = ["balewadi-high-street", "iti-road", "westend"];
var LONG = ["khadakwasla", "vetal-tekdi"];
var LONG_SLOT_MINUTES = 180;
var placeById = (id) => PLACES.find((p) => p.id === id);
var pick = (list, n) => placeById(list[n % list.length]);
function weekIndex(date) {
  return Math.max(0, Math.floor(daysBetween("2026-11-30", date) / 7));
}
function outingFor(date) {
  const w = weekIndex(date);
  return { saturdaySolo: pick(SOLO, w * 2), solo: pick(SOLO, w * 2 + 1), friends: pick(EVENING, w), longFriends: pick(LONG, w) };
}

// src/data/day-labels.ts
function span2(start, end) {
  const m = (t2) => Number(t2.slice(0, 2)) * 60 + Number(t2.slice(3, 5));
  return (m(end) - m(start) + 1440) % 1440;
}
var MORNING_IDS = /* @__PURE__ */ new Set(["wake", "sat-wake", "sun-wake"]);
var SHAKE_IDS = /* @__PURE__ */ new Set(["ready", "sat-breakfast", "sun-breakfast"]);
var NIGHT_IDS = /* @__PURE__ */ new Set(["block3", "sat-plan", "sun-prep", "k-plan", "k-late-plan"]);
var FREE_IDS = /* @__PURE__ */ new Set(["sat-free", "sun-free"]);
function dressSlots(slots, date, s) {
  const outing = outingFor(date);
  return withDinner(slots, date, s.walkTargetKm).map((x) => {
    if (MORNING_IDS.has(x.id)) return { ...x, label: x.label.replace("morning supplement", s.stackMorning || "morning supplement") };
    if (SHAKE_IDS.has(x.id)) return { ...x, label: x.label.replace("protein shake", s.stackAfterRun || "protein shake") };
    if (NIGHT_IDS.has(x.id)) return { ...x, label: x.label.replace("Night supplement + warm milk", s.stackNight || "Night supplement + warm milk") };
    if (FREE_IDS.has(x.id)) {
      const long = x.start && x.end ? span2(x.start, x.end) >= LONG_SLOT_MINUTES : false;
      const f = long ? outing.longFriends : outing.friends;
      return {
        ...x,
        label: `${x.label} \xB7 ${f.name}`,
        note: `With friends: ${f.name}, about ${f.km} km. ${f.note} On your own instead: ${outing.solo.name}. No laptop.`
      };
    }
    if (x.id === "sat-move") {
      const p = outing.saturdaySolo;
      return { ...x, label: `${x.label} \xB7 ${p.name}`, note: `${x.note} ${p.name}, about ${p.km} km: ${p.note}` };
    }
    if (x.id === "sun-move") {
      const p = outing.solo;
      return { ...x, label: `Recovery walk \xB7 ${p.name}`, note: `${p.note} About ${p.km} km from home. ${x.note}` };
    }
    return x;
  });
}

// src/data/quotes.ts
var QUOTES = [
  { line: "Day 2 is stasis. Followed by irrelevance. Followed by excruciating, painful decline. Followed by death. And that is why it is always Day 1.", by: "Jeff Bezos", source: "2016 letter to Amazon shareholders" },
  { line: "Nobody is watching the evening block. That is exactly why it counts." },
  { line: "At dawn, when you have trouble getting out of bed, tell yourself: I have to go to work, as a human being.", by: "Marcus Aurelius", source: "Meditations, Book 5 (Hays translation)" },
  { line: "A problem you solved with the solution open is a problem you have read. Close the tab and do it again." },
  { line: "The first principle is that you must not fool yourself, and you are the easiest person to fool.", by: "Richard Feynman", source: "Caltech commencement address, 1974" },
  { line: "Three problems a night, five nights a week, is sixty problems a month. The interview is lost or won in that arithmetic." },
  { line: "You do not rise to the level of your goals. You fall to the level of your systems.", by: "James Clear", source: "Atomic Habits, 2018" },
  { line: "Run before the day can argue with you." },
  { line: "No great thing is created suddenly, any more than a bunch of grapes or a fig.", by: "Epictetus", source: "Discourses, Book 1, ch. 15" },
  { line: "The interviewer is not looking for the fastest typist. They are looking for someone they would want on call with them at 2 am." },
  { line: "Simple can be harder than complex: you have to work hard to get your thinking clean to make it simple.", by: "Steve Jobs", source: "BusinessWeek interview, 1998" },
  { line: "Brute force first. Say it out loud. Then make it better. That order is the whole method." },
  { line: "It is not that we have a short time to live, but that we waste a lot of it.", by: "Seneca", source: "On the Shortness of Life, ch. 1" },
  { line: "The evening block is where the people who get the offer are, while everyone else is scrolling." },
  { line: "Clarity about what matters provides clarity about what does not.", by: "Cal Newport", source: "Deep Work, 2016" },
  { line: "You already sat the assessment once. The loop is the same work with someone watching. Practise with someone watching." },
  { line: "Tired is not the same as done. Done is a logged outcome." },
  { line: 'Your STAR stories are already true. The work is saying them in two minutes without the word "we".' },
  { line: "Every pattern you skip now is forty minutes of silence in a room with a stranger later." },
  { line: "The 5 km walk is part of the plan, not a break from it. Call home and let the day settle." },
  { line: "One honest line in the mistakes notebook is worth more than another video." },
  { line: "The Bar Raiser will ask how you knew it would work. Have the number ready." },
  { line: "Consistency is boring from the inside. That is what it looks like when it is working." },
  { line: "Sleep is study. Memory consolidates while you are out; lights out by midnight is there for a reason." },
  { line: "The person who gets the offer is not smarter than you. They finished the boring middle part." },
  { line: "Explain it to the wall before you explain it to the interviewer." },
  { line: "A weak topic is just an unvisited one. Visit it today." },
  { line: "Four weeks of this and the asked problems stop looking like a list and start looking like a set of six ideas." },
  { line: "The call can come any day. The only preparation that counts is the kind that is already done." },
  { line: "Three minutes of warm-up, then the run decides itself." },
  { line: "You are not behind. You are at Day N, and Day N has a plan." },
  { line: "Write the brute force even when you see the trick. Interviewers want to see the road, not just the destination." },
  { line: "Do the hard problem at 5:30 PM, not at 11:30 PM. Energy is a resource; spend it where it buys the most." },
  { line: "The best mock is the one that went badly on a Saturday instead of a Tuesday with an offer on the line." }
];
function quoteForDay(n) {
  const i = (n % QUOTES.length + QUOTES.length) % QUOTES.length;
  return QUOTES[i] ?? QUOTES[0];
}
var EVENING_LINES = {
  strong: [
    "That is a day that moves the needle. Same thing tomorrow, nothing clever.",
    "You did what you said you would do this morning. That sentence is rarer than it sounds."
  ],
  partial: [
    "Not everything, but the direction was right. Carry the open item and start with it.",
    "Most days look like this one. The plan survives as long as two of these do not become five."
  ],
  empty: [
    "Nothing logged yet. Start with the smallest item on the list, not the biggest.",
    "The day got away. The evening is still yours; take it back one block at a time."
  ]
};

// src/engine/mission.ts
var SHAPE = [
  { id: "m1", label: "P1", title: "Foundation Gate", share: 0.57, focus: "TWO TRACKS EVERY DAY \xB7 AI FIRST", description: "The AI track every day, first: Apna College Prime AI/ML (goal: 30 days), then the Five Minute Engineering core, then PPA, C/C++ and LSP. The DSA track alongside it: Apna Alpha, Java, chapter by chapter with its questions. Each subject is proven by code you can show, not a completion percentage." },
  { id: "m2", label: "P2", title: "SDE Fundamentals + AI Engineering", share: 0.17, focus: "DEPTH OVER COVERAGE", description: "DSA moves to daily patterns. OS, networking and DBMS get formal treatment. Docker, Kubernetes, Jenkins and CI/CD build on the pipelines you already own. The first real AI engineering work starts: embeddings, retrieval, evaluation." },
  { id: "m3", label: "P3", title: "Interview-Level Preparation", share: 0.15, focus: "MEDIUM-HEAVY DSA \xB7 LLD \xB7 SYSTEM DESIGN \xB7 SHIP A PROJECT", description: "DSA shifts medium-heavy with timed sets. Low-level and system design become a daily thread. The flagship project reaches a deployed, defensible state." },
  { id: "m4", label: "P4", title: "Interview Execution", share: 0.11, focus: "APPLY \xB7 MOCK \xB7 NEGOTIATE", description: "Company-specific preparation, mock interviews, behavioural stories, resume and portfolio polish, and applications going out in waves." }
];
function missionPhases() {
  const total = missionTotalDays();
  let start = 1;
  return SHAPE.map((s, i) => {
    const length = i === SHAPE.length - 1 ? total - start + 1 : Math.max(7, Math.round(total * s.share));
    const phase = {
      id: s.id,
      label: s.label,
      title: s.title,
      startDay: start,
      endDay: Math.min(total, start + length - 1),
      focus: s.focus,
      description: s.description
    };
    start = phase.endDay + 1;
    return phase;
  });
}
function phaseForDay(n) {
  const day = clampDay(n);
  const phases = missionPhases();
  return phases.find((p) => day >= p.startDay && day <= p.endDay) ?? phases[0];
}
function dayContext(n) {
  const day = clampDay(n);
  const date = dateForDay(day);
  const phase = phaseForDay(day);
  return {
    day,
    date,
    week: weekOfDay(day),
    phase,
    dayInPhase: day - phase.startDay + 1,
    isSunday: isSunday(date),
    isReviewDay: isSunday(date),
    daysLeft: Math.max(0, missionTotalDays() - day)
  };
}

// src/engine/streams.ts
var GRACE = 1.1;
function takeByBudget(queue, minutesOf2, budget) {
  const out = [];
  let used = 0;
  for (const item of queue) {
    const m = minutesOf2(item);
    if (out.length > 0 && used + m > budget * GRACE) break;
    out.push(item);
    used += m;
    if (used >= budget) break;
  }
  return out;
}
var MIN_START = 30;
function takeToFill(queue, minutesOf2, budget) {
  const out = [];
  let used = 0;
  for (const item of queue) {
    if (used >= budget || out.length > 0 && budget - used < MIN_START) break;
    out.push(item);
    used += minutesOf2(item);
  }
  return out;
}
var tiersOf = (stream) => stream === "dsa" ? DSA_TIERS : AI_TIERS;
function tierQueue(tier, open) {
  const queues = FOUNDATION_SUBJECTS.filter((s) => s.tier === tier).map(
    (subject) => subject.milestones.filter((m) => m.mandatory && open(m.id)).map((milestone) => ({ subject, milestone }))
  );
  if (SEQUENTIAL_TIERS.has(tier)) return queues.flat();
  const out = [];
  const longest = Math.max(0, ...queues.map((q) => q.length));
  for (let i = 0; i < longest; i += 1) {
    for (const q of queues) {
      const slot = q[i];
      if (slot) out.push(slot);
    }
  }
  return out;
}
function streamQueue(stream, open) {
  return tiersOf(stream).flatMap((t2) => tierQueue(t2, open));
}
function streamOpen(state, stream) {
  return streamQueue(stream, (id) => !state.foundation[id]).length > 0;
}
function streamCapacity(state, date) {
  const type = dayTypeFor(state, date);
  const settings = scheduleSettingsFor(state, date);
  const slots = daySlots(settings, type, exerciseSlotFor(state, date), "general");
  const sum = (stream) => {
    const roles = trackRoles(stream, type);
    return slots.filter((x) => x.study !== void 0 && roles.includes(x.study)).reduce((n, x) => n + x.capacity, 0);
  };
  return { ai: sum("ai"), dsa: sum("dsa") };
}
function budgetsFor(cap, aiOpen, dsaOpen) {
  if (!dsaOpen) return { ai: cap.ai, dsa: 0 };
  if (!aiOpen) return { ai: 0, dsa: cap.ai + cap.dsa };
  return { ...cap };
}

// src/engine/courses.ts
var COURSE1_GOAL_DAYS = 30;
function withCourseClosed(state, tier) {
  const ticks = Object.fromEntries(FOUNDATION_SUBJECTS.filter((s) => s.tier === tier).flatMap((s) => s.milestones.map((m) => [m.id, true])));
  return { ...state, foundation: { ...state.foundation, ...ticks } };
}
function forecast(state, fromDay) {
  const open = (id) => !state.foundation[id];
  const queues = { ai: streamQueue("ai", open), dsa: streamQueue("dsa", open) };
  const lastOf = /* @__PURE__ */ new Map();
  for (const q of Object.values(queues)) for (const x of q) lastOf.set(x.subject.tier, x.milestone.id);
  const eta = /* @__PURE__ */ new Map();
  const remaining = /* @__PURE__ */ new Map();
  const apnaDone = withCourseClosed(state, 1);
  const horizon = fromDay + 400;
  const RECALL = 25;
  for (let day = fromDay; day < horizon && (queues.ai.length || queues.dsa.length); day += 1) {
    const date = dateForDay(day);
    const cap = streamCapacity(eta.has(1) ? apnaDone : state, date);
    const budget = budgetsFor({ ai: Math.max(0, cap.ai - RECALL), dsa: cap.dsa }, queues.ai.length > 0, queues.dsa.length > 0);
    for (const stream of ["ai", "dsa"]) {
      let left = budget[stream];
      while (left > 0 && queues[stream].length > 0) {
        const head = queues[stream][0];
        const rem = remaining.get(head.milestone.id) ?? head.milestone.estMinutes;
        if (rem > left) {
          remaining.set(head.milestone.id, rem - left);
          left = 0;
          break;
        }
        left -= rem;
        queues[stream] = queues[stream].slice(1);
        if (lastOf.get(head.subject.tier) === head.milestone.id) eta.set(head.subject.tier, day);
      }
    }
  }
  return eta;
}
function courseProgress(state, day = currentDay()) {
  const total = missionTotalDays();
  const eta = forecast(state, day);
  const seen = { ai: 0, dsa: 0 };
  return COURSE_ORDER.map((tier) => {
    const stream = streamOf(tier);
    const milestones = FOUNDATION_SUBJECTS.filter((s) => s.tier === tier).flatMap((s) => s.milestones.filter((m) => m.mandatory));
    const count2 = milestones.length;
    const open = milestones.filter((m) => !state.foundation[m.id]);
    const left = open.length;
    const status = left === 0 ? "done" : ["active", "next"][seen[stream]] ?? "queued";
    if (left > 0) seen[stream] += 1;
    const etaDay = left === 0 ? null : eta.get(tier) ?? null;
    return {
      tier,
      stream,
      label: TIER_LABEL[tier],
      short: TIER_SHORT[tier],
      total: count2,
      done: count2 - left,
      pct: count2 === 0 ? 100 : Math.round((count2 - left) / count2 * 100),
      minutesLeft: open.reduce((n, m) => n + m.estMinutes, 0),
      status,
      etaDay,
      etaDate: etaDay === null || etaDay > total ? null : dateForDay(etaDay)
    };
  });
}
function course1Goal(state, day = currentDay()) {
  const c1 = courseProgress(state, day).find((c) => c.tier === 1);
  const goalDate = dateForDay(COURSE1_GOAL_DAYS);
  const expected = Math.min(c1.total, Math.round(c1.total * Math.min(day, COURSE1_GOAL_DAYS) / COURSE1_GOAL_DAYS));
  return {
    goalDay: COURSE1_GOAL_DAYS,
    goalDate,
    etaDay: c1.etaDay,
    done: c1.status === "done",
    expected,
    ticked: c1.done,
    total: c1.total,
    behind: expected - c1.done,
    daysLeft: Math.max(0, daysBetween(dateForDay(day), goalDate) + 1)
  };
}

// src/engine/foundation.ts
function subjectProgress(state, subject) {
  const total = subject.milestones.length;
  const done = subject.milestones.filter((m) => state.foundation[m.id]).length;
  const mandatory = subject.milestones.filter((m) => m.mandatory);
  const mandatoryDone = mandatory.filter((m) => state.foundation[m.id]).length;
  let status;
  if (done === 0) status = "not_started";
  else if (mandatoryDone < mandatory.length) status = "in_progress";
  else if (done < total) status = "completed";
  else status = "verified";
  return {
    subject,
    status,
    done,
    total,
    mandatoryDone,
    mandatoryTotal: mandatory.length,
    pct: total === 0 ? 0 : Math.round(done / total * 100)
  };
}
function allSubjectProgress(state) {
  return FOUNDATION_SUBJECTS.map((s) => subjectProgress(state, s));
}
function gateStatus(state) {
  const progress = allSubjectProgress(state);
  const mandatoryDone = progress.reduce((s, p) => s + p.mandatoryDone, 0);
  const earned = mandatoryDone >= MANDATORY_MILESTONE_COUNT;
  return {
    mandatoryDone,
    mandatoryTotal: MANDATORY_MILESTONE_COUNT,
    pct: Math.round(mandatoryDone / MANDATORY_MILESTONE_COUNT * 100),
    earned,
    unlocked: Boolean(state.foundationUnlockedAt),
    overridden: state.foundationOverride === true,
    unlockedAt: state.foundationUnlockedAt,
    blockingSubjects: progress.filter((p) => p.mandatoryDone < p.mandatoryTotal).map((p) => p.subject.name)
  };
}

// src/data/tasks/ai.ts
var AI_TASKS = [
  {
    id: "ai-embed-1",
    title: "Embeddings deep dive \u2014 dimensionality, similarity metrics, model choice",
    track: "ai",
    priority: "P0",
    estMinutes: 90,
    careerValue: 9,
    difficulty: "core",
    proof: "notes",
    targetRole: "ai-engineer",
    interviewCritical: true,
    portfolioCritical: false,
    optional: false,
    rationale: "Every RAG and semantic-search question starts here. Cosine vs dot product and when normalisation matters are standard screening questions."
  },
  {
    id: "ai-vector-1",
    title: "Vector database hands-on \u2014 pgvector, index types, recall vs latency",
    track: "ai",
    priority: "P0",
    estMinutes: 120,
    careerValue: 9,
    difficulty: "core",
    proof: "implement",
    targetRole: "ai-engineer",
    prereqs: ["ai-embed-1"],
    interviewCritical: true,
    portfolioCritical: true,
    optional: false,
    rationale: "pgvector keeps Postgres as the single datastore, which matches the backend track and avoids adding a service to explain in a design round."
  },
  {
    id: "ai-retrieval-1",
    title: "Hybrid retrieval \u2014 BM25 plus dense, and why pure vector search underperforms",
    track: "ai",
    priority: "P0",
    estMinutes: 120,
    careerValue: 9,
    difficulty: "advanced",
    proof: "implement",
    targetRole: "ai-engineer",
    prereqs: ["ai-vector-1"],
    interviewCritical: true,
    portfolioCritical: true,
    optional: false,
    rationale: "Naming the failure mode of pure dense retrieval on exact identifiers separates production experience from tutorial experience."
  },
  {
    id: "ai-rerank-1",
    title: "Reranking \u2014 cross-encoder stage and its latency and cost tradeoff",
    track: "ai",
    priority: "P1",
    estMinutes: 90,
    careerValue: 8,
    difficulty: "advanced",
    proof: "implement",
    targetRole: "ai-engineer",
    prereqs: ["ai-retrieval-1"],
    interviewCritical: true,
    portfolioCritical: true,
    optional: false
  },
  {
    id: "ai-eval-1",
    title: "Retrieval evaluation harness \u2014 hit-rate, MRR, nDCG on a labelled set",
    track: "ai",
    priority: "P0",
    estMinutes: 150,
    careerValue: 10,
    difficulty: "advanced",
    proof: "implement",
    targetRole: "ai-engineer",
    prereqs: ["ai-retrieval-1"],
    interviewCritical: true,
    portfolioCritical: true,
    optional: false,
    rationale: "The highest-leverage item in this track. Being able to say how you knew your RAG system was good is the differentiator, and a measured number is what makes that answer land."
  },
  {
    id: "ai-eval-2",
    title: "Answer-quality evaluation \u2014 groundedness and faithfulness scoring",
    track: "ai",
    priority: "P1",
    estMinutes: 120,
    careerValue: 9,
    difficulty: "advanced",
    proof: "implement",
    targetRole: "ai-engineer",
    prereqs: ["ai-eval-1"],
    interviewCritical: true,
    portfolioCritical: true,
    optional: false
  },
  {
    id: "ai-serve-1",
    title: "FastAPI AI service \u2014 streaming responses, timeouts, backpressure",
    track: "ai",
    priority: "P0",
    estMinutes: 150,
    careerValue: 9,
    difficulty: "core",
    proof: "implement",
    targetRole: "both",
    interviewCritical: true,
    portfolioCritical: true,
    optional: false,
    rationale: "Directly reuses your Django and Flask background. FastAPI is the default serving layer in AI job descriptions."
  },
  {
    id: "ai-serve-2",
    title: "Caching and cost control \u2014 semantic cache, token budgets, model routing",
    track: "ai",
    priority: "P1",
    estMinutes: 120,
    careerValue: 8,
    difficulty: "advanced",
    proof: "implement",
    targetRole: "ai-engineer",
    prereqs: ["ai-serve-1"],
    interviewCritical: true,
    portfolioCritical: true,
    optional: false
  },
  {
    id: "ai-serve-3",
    title: "Observability for LLM systems \u2014 tracing, token accounting, latency budgets",
    track: "ai",
    priority: "P1",
    estMinutes: 100,
    careerValue: 8,
    difficulty: "advanced",
    proof: "implement",
    targetRole: "ai-engineer",
    prereqs: ["ai-serve-1"],
    interviewCritical: false,
    portfolioCritical: true,
    optional: false,
    rationale: "Builds directly on your existing Jenkins and CI/CD instincts \u2014 same discipline, applied to an inference path."
  },
  {
    id: "ai-agent-1",
    title: "Tool calling and agent loop \u2014 build one from scratch, no framework",
    track: "ai",
    priority: "P0",
    estMinutes: 150,
    careerValue: 9,
    difficulty: "advanced",
    proof: "implement",
    targetRole: "ai-engineer",
    interviewCritical: true,
    portfolioCritical: true,
    optional: false,
    rationale: "Writing the loop yourself once makes every agent framework legible and is a common live-coding prompt for AI roles."
  },
  {
    id: "ai-agent-2",
    title: "Agent memory, planning and guardrails",
    track: "ai",
    priority: "P1",
    estMinutes: 120,
    careerValue: 8,
    difficulty: "advanced",
    proof: "notes",
    targetRole: "ai-engineer",
    prereqs: ["ai-agent-1"],
    interviewCritical: true,
    portfolioCritical: false,
    optional: false
  },
  {
    id: "ai-agent-3",
    title: "Agent evaluation \u2014 trajectory scoring and regression suite",
    track: "ai",
    priority: "P2",
    estMinutes: 120,
    careerValue: 7,
    difficulty: "advanced",
    proof: "implement",
    targetRole: "ai-engineer",
    prereqs: ["ai-agent-2"],
    interviewCritical: false,
    portfolioCritical: true,
    optional: false
  },
  {
    id: "ai-dl-1",
    title: "Transformer internals \u2014 attention maths worked through by hand",
    track: "ai",
    priority: "P1",
    estMinutes: 150,
    careerValue: 8,
    difficulty: "advanced",
    proof: "notes",
    targetRole: "ai-engineer",
    interviewCritical: true,
    portfolioCritical: false,
    optional: false,
    rationale: "Asked in depth at Google and at AI-first companies. Applied-only candidates get filtered here."
  },
  {
    id: "ai-dl-2",
    title: "Fine-tuning vs prompting vs RAG \u2014 decision framework with cost model",
    track: "ai",
    priority: "P1",
    estMinutes: 90,
    careerValue: 8,
    difficulty: "core",
    proof: "notes",
    targetRole: "ai-engineer",
    interviewCritical: true,
    portfolioCritical: false,
    optional: false
  },
  {
    id: "ai-dl-3",
    title: "LoRA and quantisation \u2014 read the papers, reproduce the intuition",
    track: "ai",
    priority: "P2",
    estMinutes: 150,
    careerValue: 6,
    difficulty: "advanced",
    proof: "notes",
    targetRole: "ai-engineer",
    prereqs: ["ai-dl-1"],
    interviewCritical: false,
    portfolioCritical: false,
    optional: true
  },
  {
    id: "ai-sd-1",
    title: "System design for AI \u2014 design a RAG platform at scale",
    track: "ai",
    priority: "P0",
    estMinutes: 120,
    careerValue: 10,
    difficulty: "advanced",
    proof: "exercise",
    targetRole: "ai-engineer",
    prereqs: ["ai-eval-1", "ai-serve-1"],
    interviewCritical: true,
    portfolioCritical: false,
    optional: false,
    rationale: "The AI-role equivalent of a classic system design round: ingestion, indexing, serving, evaluation and cost, all defended out loud."
  }
];

// src/data/tasks/dsa.ts
var DSA_PATTERNS = [
  { id: "arrays", name: "Arrays & Hashing", weight: 10, priority: "P0", difficulty: "core", targetProblems: 12 },
  { id: "twopointers", name: "Two Pointers", weight: 9, priority: "P0", difficulty: "core", targetProblems: 8 },
  { id: "sliding", name: "Sliding Window", weight: 9, priority: "P0", difficulty: "core", targetProblems: 8 },
  { id: "binarysearch", name: "Binary Search", weight: 10, priority: "P0", difficulty: "core", targetProblems: 10, note: "Include binary-search-on-the-answer \u2014 the variant that is easy to miss." },
  { id: "stack", name: "Stack", weight: 8, priority: "P0", difficulty: "core", targetProblems: 8, note: "Monotonic stack is the high-value sub-pattern." },
  { id: "queue", name: "Queue & Deque", weight: 6, priority: "P1", difficulty: "core", targetProblems: 5 },
  { id: "linkedlist", name: "Linked List", weight: 8, priority: "P0", difficulty: "core", targetProblems: 8 },
  { id: "trees", name: "Trees", weight: 10, priority: "P0", difficulty: "core", targetProblems: 14 },
  { id: "bst", name: "Binary Search Tree", weight: 8, priority: "P0", difficulty: "core", targetProblems: 6 },
  { id: "heap", name: "Heap & Priority Queue", weight: 8, priority: "P0", difficulty: "core", targetProblems: 7, note: "Top-K and merge-K are the recurring shapes." },
  { id: "graphs", name: "Graphs", weight: 10, priority: "P0", difficulty: "advanced", targetProblems: 14, note: "BFS/DFS, topological sort, union-find. Several of the asked problems in the Amazon module are graph problems." },
  { id: "recursion", name: "Recursion", weight: 8, priority: "P0", difficulty: "core", targetProblems: 6 },
  { id: "backtracking", name: "Backtracking", weight: 8, priority: "P1", difficulty: "advanced", targetProblems: 8 },
  { id: "greedy", name: "Greedy", weight: 7, priority: "P1", difficulty: "advanced", targetProblems: 7 },
  { id: "dp1", name: "1-D Dynamic Programming", weight: 9, priority: "P0", difficulty: "advanced", targetProblems: 12 },
  { id: "dp2", name: "2-D Dynamic Programming", weight: 8, priority: "P1", difficulty: "advanced", targetProblems: 8 },
  { id: "intervals", name: "Intervals", weight: 7, priority: "P1", difficulty: "core", targetProblems: 6 },
  { id: "bits", name: "Bit Manipulation", weight: 6, priority: "P1", difficulty: "core", targetProblems: 6 },
  { id: "tries", name: "Tries", weight: 6, priority: "P2", difficulty: "advanced", targetProblems: 4 }
];
var DSA_PATTERN_IDS = DSA_PATTERNS.map((p) => p.id);
var DSA_TASKS = DSA_PATTERNS.flatMap((p) => [
  {
    id: `dsa-${p.id}-learn`,
    title: `${p.name} \u2014 learn the pattern and its invariants`,
    track: "dsa",
    priority: p.priority,
    estMinutes: 60,
    careerValue: p.weight,
    difficulty: p.difficulty,
    proof: "notes",
    targetRole: "both",
    source: "NeetCode",
    interviewCritical: true,
    portfolioCritical: false,
    optional: p.priority === "P2",
    rationale: p.note
  },
  {
    id: `dsa-${p.id}-drill`,
    title: `${p.name} \u2014 solve ${p.targetProblems} problems, tagged and timed`,
    track: "dsa",
    priority: p.priority,
    estMinutes: p.targetProblems * 20,
    careerValue: p.weight,
    difficulty: p.difficulty,
    proof: "exercise",
    targetRole: "both",
    source: "LeetCode",
    prereqs: [`dsa-${p.id}-learn`],
    interviewCritical: true,
    portfolioCritical: false,
    optional: p.priority === "P2"
  }
]);
var DSA_META_TASKS = [
  {
    id: "dsa-timed-1",
    title: "Weekly timed set \u2014 3 problems, no hints, solve times logged",
    track: "dsa",
    priority: "P0",
    estMinutes: 90,
    careerValue: 10,
    difficulty: "core",
    proof: "checkpoint",
    targetRole: "both",
    interviewCritical: true,
    portfolioCritical: false,
    optional: false,
    rationale: "Untimed solving hides the real gap. Interviews are 35 minutes with someone watching."
  },
  {
    id: "dsa-amazon-1",
    title: "Amazon-tagged set \u2014 graphs, heaps, intervals, BFS-heavy problems",
    track: "dsa",
    priority: "P1",
    estMinutes: 120,
    careerValue: 9,
    difficulty: "advanced",
    proof: "exercise",
    targetRole: "sde",
    prereqs: ["dsa-graphs-drill", "dsa-heap-drill"],
    interviewCritical: true,
    portfolioCritical: false,
    optional: false,
    rationale: "Amazon loops lean toward graph and heap shapes. Treat the tag as a hint about distribution, not a guarantee of content."
  },
  {
    id: "dsa-google-1",
    title: "Google-style set \u2014 harder algorithmic reasoning, fewer templates",
    track: "dsa",
    priority: "P1",
    estMinutes: 120,
    careerValue: 9,
    difficulty: "advanced",
    proof: "exercise",
    targetRole: "sde",
    prereqs: ["dsa-dp1-drill", "dsa-graphs-drill"],
    interviewCritical: true,
    portfolioCritical: false,
    optional: false
  },
  {
    id: "dsa-revision-1",
    title: "Cold re-solve loop \u2014 5 old problems, under 20 minutes each",
    track: "dsa",
    priority: "P0",
    estMinutes: 100,
    careerValue: 10,
    difficulty: "core",
    proof: "checkpoint",
    targetRole: "both",
    interviewCritical: true,
    portfolioCritical: false,
    optional: false,
    rationale: "Retention is the metric that matters, not cumulative solve count. A problem you cannot re-solve cold was never learned."
  }
];

// src/data/tasks/cs.ts
var mk = (t2) => ({
  track: "cs",
  targetRole: "both",
  ...t2
});
var CS_TASKS = [
  // ---- Operating systems -------------------------------------------------
  mk({
    id: "cs-os-1",
    title: "Processes vs threads, context switching, scheduling algorithms",
    priority: "P0",
    estMinutes: 90,
    careerValue: 8,
    difficulty: "core",
    proof: "notes",
    interviewCritical: true,
    portfolioCritical: false,
    optional: false,
    rationale: "Core operating-systems material for SDE loops, and directly adjacent to your telecom systems work."
  }),
  mk({
    id: "cs-os-2",
    title: "Memory: virtual memory, paging, segmentation, TLB",
    priority: "P0",
    estMinutes: 90,
    careerValue: 8,
    difficulty: "core",
    proof: "notes",
    interviewCritical: true,
    portfolioCritical: false,
    optional: false
  }),
  mk({
    id: "cs-os-3",
    title: "Synchronisation: mutex, semaphore, deadlock conditions and prevention",
    priority: "P0",
    estMinutes: 90,
    careerValue: 9,
    difficulty: "core",
    proof: "implement",
    prereqs: ["cs-os-1"],
    interviewCritical: true,
    portfolioCritical: false,
    optional: false,
    rationale: "Overlaps the LSP foundation work \u2014 do them close together and the second one costs almost nothing."
  }),
  mk({
    id: "cs-os-4",
    title: "IPC and file systems \u2014 inodes, journaling, buffering",
    priority: "P1",
    estMinutes: 75,
    careerValue: 6,
    difficulty: "core",
    proof: "notes",
    interviewCritical: false,
    portfolioCritical: false,
    optional: false
  }),
  // ---- Networking --------------------------------------------------------
  mk({
    id: "cs-net-1",
    title: "TCP/IP stack, handshake, flow control, congestion control",
    priority: "P0",
    estMinutes: 90,
    careerValue: 9,
    difficulty: "core",
    proof: "notes",
    interviewCritical: true,
    portfolioCritical: false,
    optional: false,
    rationale: "Your strongest existing edge. Two years of 4G/5G work makes this a differentiator rather than a revision item."
  }),
  mk({
    id: "cs-net-2",
    title: "HTTP/1.1 vs HTTP/2 vs HTTP/3, TLS handshake, DNS resolution",
    priority: "P0",
    estMinutes: 90,
    careerValue: 8,
    difficulty: "core",
    proof: "notes",
    interviewCritical: true,
    portfolioCritical: false,
    optional: false
  }),
  mk({
    id: "cs-net-3",
    title: "Load balancing, reverse proxies, WebSockets, keep-alive",
    priority: "P1",
    estMinutes: 75,
    careerValue: 8,
    difficulty: "core",
    proof: "notes",
    prereqs: ["cs-net-2"],
    interviewCritical: true,
    portfolioCritical: false,
    optional: false
  }),
  // ---- Databases ---------------------------------------------------------
  mk({
    id: "cs-db-1",
    title: "SQL depth \u2014 joins, window functions, query plans",
    priority: "P0",
    estMinutes: 120,
    careerValue: 9,
    difficulty: "core",
    proof: "exercise",
    interviewCritical: true,
    portfolioCritical: false,
    optional: false
  }),
  mk({
    id: "cs-db-2",
    title: "Indexes \u2014 B-tree internals, covering indexes, EXPLAIN ANALYZE",
    priority: "P0",
    estMinutes: 90,
    careerValue: 9,
    difficulty: "advanced",
    proof: "implement",
    prereqs: ["cs-db-1"],
    interviewCritical: true,
    portfolioCritical: false,
    optional: false,
    rationale: "Reading a query plan out loud is a fast credibility signal in a backend round."
  }),
  mk({
    id: "cs-db-3",
    title: "Transactions, ACID, isolation levels and the anomalies each allows",
    priority: "P0",
    estMinutes: 90,
    careerValue: 9,
    difficulty: "advanced",
    proof: "notes",
    interviewCritical: true,
    portfolioCritical: false,
    optional: false
  }),
  mk({
    id: "cs-db-4",
    title: "Normalisation, denormalisation, relational vs NoSQL tradeoffs",
    priority: "P1",
    estMinutes: 75,
    careerValue: 7,
    difficulty: "core",
    proof: "notes",
    interviewCritical: true,
    portfolioCritical: false,
    optional: false
  }),
  // ---- OOP and design ----------------------------------------------------
  mk({
    id: "cs-oop-1",
    title: "SOLID principles with real refactors, not definitions",
    priority: "P1",
    estMinutes: 90,
    careerValue: 7,
    difficulty: "core",
    proof: "implement",
    interviewCritical: true,
    portfolioCritical: false,
    optional: false
  }),
  mk({
    id: "cs-oop-2",
    title: "Low-level design \u2014 parking lot, rate limiter, cache, from scratch",
    priority: "P1",
    estMinutes: 120,
    careerValue: 8,
    difficulty: "advanced",
    proof: "implement",
    prereqs: ["cs-oop-1"],
    interviewCritical: true,
    portfolioCritical: false,
    optional: false
  }),
  // ---- System design -----------------------------------------------------
  mk({
    id: "cs-sd-1",
    title: "Building blocks \u2014 caching, queues, sharding, replication, consistency",
    priority: "P0",
    estMinutes: 150,
    careerValue: 10,
    difficulty: "advanced",
    proof: "notes",
    interviewCritical: true,
    portfolioCritical: false,
    optional: false,
    rationale: "Required at Amazon and Microsoft from SDE-2 upward, and you are interviewing at roughly that band with two years plus depth."
  }),
  mk({
    id: "cs-sd-2",
    title: "Design a URL shortener \u2014 end to end, with numbers",
    priority: "P0",
    estMinutes: 90,
    careerValue: 9,
    difficulty: "advanced",
    proof: "exercise",
    prereqs: ["cs-sd-1"],
    interviewCritical: true,
    portfolioCritical: false,
    optional: false
  }),
  mk({
    id: "cs-sd-3",
    title: "Design a notification system \u2014 fan-out, retries, idempotency",
    priority: "P1",
    estMinutes: 90,
    careerValue: 8,
    difficulty: "advanced",
    proof: "exercise",
    prereqs: ["cs-sd-1"],
    interviewCritical: true,
    portfolioCritical: false,
    optional: false
  }),
  mk({
    id: "cs-sd-4",
    title: "Design a chat system \u2014 presence, ordering, delivery guarantees",
    priority: "P1",
    estMinutes: 90,
    careerValue: 8,
    difficulty: "advanced",
    proof: "exercise",
    prereqs: ["cs-sd-1"],
    interviewCritical: true,
    portfolioCritical: false,
    optional: false
  }),
  mk({
    id: "cs-sd-5",
    title: "Design a file storage service \u2014 chunking, dedupe, metadata",
    priority: "P2",
    estMinutes: 90,
    careerValue: 7,
    difficulty: "advanced",
    proof: "exercise",
    prereqs: ["cs-sd-1"],
    interviewCritical: false,
    portfolioCritical: false,
    optional: true
  }),
  mk({
    id: "cs-sd-6",
    title: "Design a news feed \u2014 ranking, fan-out on read vs write",
    priority: "P2",
    estMinutes: 90,
    careerValue: 7,
    difficulty: "advanced",
    proof: "exercise",
    prereqs: ["cs-sd-1"],
    interviewCritical: false,
    portfolioCritical: false,
    optional: true
  }),
  mk({
    id: "cs-sd-7",
    title: "Distributed systems basics \u2014 CAP, consensus, leader election",
    priority: "P1",
    estMinutes: 120,
    careerValue: 8,
    difficulty: "advanced",
    proof: "notes",
    prereqs: ["cs-sd-1"],
    interviewCritical: true,
    portfolioCritical: false,
    optional: false
  })
];

// src/data/tasks/backend.ts
var mk2 = (t2) => ({
  track: "backend",
  targetRole: "both",
  ...t2
});
var BACKEND_TASKS = [
  mk2({
    id: "be-py-1",
    title: "Python internals \u2014 GIL, memory model, references, descriptors",
    priority: "P1",
    estMinutes: 90,
    careerValue: 8,
    difficulty: "advanced",
    proof: "notes",
    interviewCritical: true,
    portfolioCritical: false,
    optional: false,
    rationale: "Expect a GIL question in a Python-heavy loop."
  }),
  mk2({
    id: "be-py-2",
    title: "asyncio in anger \u2014 event loop, gather, cancellation, blocking-call traps",
    priority: "P0",
    estMinutes: 120,
    careerValue: 9,
    difficulty: "advanced",
    proof: "implement",
    prereqs: ["be-py-1"],
    interviewCritical: true,
    portfolioCritical: true,
    optional: false,
    rationale: "Prerequisite for FastAPI serving work \u2014 a blocking call inside an async handler is the classic production incident."
  }),
  mk2({
    id: "be-drf-1",
    title: "DRF at production depth \u2014 serializers, viewsets, permissions, throttling",
    priority: "P1",
    estMinutes: 120,
    careerValue: 8,
    difficulty: "core",
    proof: "implement",
    interviewCritical: true,
    portfolioCritical: true,
    optional: false,
    rationale: "Builds on Django you already use daily. Fast return relative to time spent."
  }),
  mk2({
    id: "be-drf-2",
    title: "Django ORM performance \u2014 N+1, select_related, prefetch_related, query counts",
    priority: "P0",
    estMinutes: 90,
    careerValue: 9,
    difficulty: "advanced",
    proof: "implement",
    prereqs: ["be-drf-1"],
    interviewCritical: true,
    portfolioCritical: false,
    optional: false,
    rationale: "A frequent cause of slow Django endpoints, and a natural follow-up question."
  }),
  mk2({
    id: "be-fastapi-1",
    title: "FastAPI \u2014 dependency injection, Pydantic v2, background tasks, lifespan",
    priority: "P0",
    estMinutes: 120,
    careerValue: 9,
    difficulty: "core",
    proof: "implement",
    prereqs: ["be-py-2"],
    interviewCritical: true,
    portfolioCritical: true,
    optional: false,
    rationale: "The default serving layer in AI job descriptions. Highest-value backend item for the target role."
  }),
  mk2({
    id: "be-auth-1",
    title: "Auth done properly \u2014 JWT, refresh rotation, RBAC, session tradeoffs",
    priority: "P0",
    estMinutes: 120,
    careerValue: 9,
    difficulty: "core",
    proof: "implement",
    interviewCritical: true,
    portfolioCritical: true,
    optional: false
  }),
  mk2({
    id: "be-pg-1",
    title: "PostgreSQL operationally \u2014 connection pooling, migrations, backups",
    priority: "P1",
    estMinutes: 90,
    careerValue: 8,
    difficulty: "core",
    proof: "implement",
    interviewCritical: true,
    portfolioCritical: true,
    optional: false
  }),
  mk2({
    id: "be-redis-1",
    title: "Redis \u2014 caching patterns, TTL, invalidation, stampede protection",
    priority: "P0",
    estMinutes: 90,
    careerValue: 8,
    difficulty: "core",
    proof: "implement",
    interviewCritical: true,
    portfolioCritical: true,
    optional: false
  }),
  mk2({
    id: "be-celery-1",
    title: "Background jobs \u2014 Celery, retries, idempotency, dead-letter handling",
    priority: "P1",
    estMinutes: 120,
    careerValue: 8,
    difficulty: "advanced",
    proof: "implement",
    prereqs: ["be-redis-1"],
    interviewCritical: true,
    portfolioCritical: true,
    optional: false
  }),
  mk2({
    id: "be-test-1",
    title: "Testing \u2014 pytest fixtures, factories, mocking boundaries, coverage that means something",
    priority: "P1",
    estMinutes: 90,
    careerValue: 7,
    difficulty: "core",
    proof: "implement",
    interviewCritical: false,
    portfolioCritical: true,
    optional: false,
    rationale: "A gap code review keeps flagging. Cheap to close."
  }),
  mk2({
    id: "be-docker-1",
    title: "Docker for Python services \u2014 multi-stage builds, slim images, compose",
    priority: "P0",
    estMinutes: 90,
    careerValue: 8,
    difficulty: "core",
    proof: "implement",
    interviewCritical: true,
    portfolioCritical: true,
    optional: false,
    rationale: "Extends CI/CD ground you already own from Jenkins work."
  }),
  mk2({
    id: "be-api-1",
    title: "API design \u2014 versioning, pagination, error contracts, idempotency keys",
    priority: "P1",
    estMinutes: 90,
    careerValue: 8,
    difficulty: "core",
    proof: "notes",
    interviewCritical: true,
    portfolioCritical: false,
    optional: false
  }),
  mk2({
    id: "be-deploy-1",
    title: "Deploy a service properly \u2014 health checks, logging, metrics, zero-downtime",
    priority: "P1",
    estMinutes: 120,
    careerValue: 8,
    difficulty: "advanced",
    proof: "project",
    prereqs: ["be-docker-1"],
    interviewCritical: false,
    portfolioCritical: true,
    optional: false
  })
];

// src/data/tasks/java-react.ts
var JAVA_TASKS = [
  {
    id: "java-1",
    title: "Java syntax, OOP and collections \u2014 refresh to fluency",
    track: "java",
    priority: "P2",
    estMinutes: 120,
    careerValue: 6,
    difficulty: "core",
    proof: "exercise",
    targetRole: "sde",
    interviewCritical: true,
    portfolioCritical: false,
    optional: false,
    rationale: "Amazon and Microsoft accept Python, so Java is optionality rather than a requirement. Kept at P2 on purpose."
  },
  {
    id: "java-2",
    title: "Generics, exceptions, streams and lambdas",
    track: "java",
    priority: "P2",
    estMinutes: 90,
    careerValue: 5,
    difficulty: "core",
    proof: "exercise",
    targetRole: "sde",
    prereqs: ["java-1"],
    interviewCritical: false,
    portfolioCritical: false,
    optional: false
  },
  {
    id: "java-3",
    title: "Concurrency and JVM basics \u2014 threads, executors, heap vs stack, GC",
    track: "java",
    priority: "P2",
    estMinutes: 120,
    careerValue: 6,
    difficulty: "advanced",
    proof: "notes",
    targetRole: "sde",
    prereqs: ["java-2"],
    interviewCritical: true,
    portfolioCritical: false,
    optional: false
  },
  {
    id: "java-4",
    title: "Spring Boot \u2014 DI, REST controllers, JPA basics, one working service",
    track: "java",
    priority: "P3",
    estMinutes: 180,
    careerValue: 5,
    difficulty: "core",
    proof: "project",
    targetRole: "sde",
    prereqs: ["java-3"],
    interviewCritical: false,
    portfolioCritical: false,
    optional: true,
    rationale: "Only worth the time if a specific target role asks for Java. Otherwise the hours belong to AI."
  }
];
var REACT_TASKS = [
  {
    id: "react-1",
    title: "Modern React \u2014 hooks, effects, state patterns, when to reach for context",
    track: "react",
    priority: "P2",
    estMinutes: 90,
    careerValue: 5,
    difficulty: "core",
    proof: "implement",
    targetRole: "both",
    interviewCritical: false,
    portfolioCritical: true,
    optional: false,
    rationale: "Enough to keep full-stack claims defensible on the resume. Not an interview focus for AI roles."
  },
  {
    id: "react-2",
    title: "API integration, forms, auth flows, error and loading states",
    track: "react",
    priority: "P2",
    estMinutes: 90,
    careerValue: 5,
    difficulty: "core",
    proof: "implement",
    targetRole: "both",
    prereqs: ["react-1"],
    interviewCritical: false,
    portfolioCritical: true,
    optional: false
  },
  {
    id: "react-3",
    title: "Performance \u2014 memoisation, list virtualisation, bundle size",
    track: "react",
    priority: "P3",
    estMinutes: 75,
    careerValue: 4,
    difficulty: "advanced",
    proof: "notes",
    targetRole: "both",
    prereqs: ["react-2"],
    interviewCritical: false,
    portfolioCritical: false,
    optional: true
  }
];

// src/data/projects/portfolio.ts
var PORTFOLIO_PROJECTS = [
  {
    id: "proj-blueprint",
    name: "Ruturaj Blueprint",
    tagline: "This application \u2014 a career execution system with real accountability.",
    status: "shipped",
    why: "Already built, already deployed, already used daily. A project someone actually uses beats a tutorial clone, and it demonstrates product judgement rather than framework familiarity.",
    stack: ["React", "TypeScript", "Vite", "Netlify Functions", "Netlify Blobs"],
    headline: "Scheduled server-side jobs that read real user state and send personalised accountability mail.",
    taskIds: ["proj-writeup"],
    problem: "Course lists and spreadsheets record intent, not behaviour. You needed one place that decides tonight from what actually got done, scores the day against the plan it set, and sends two mails a day that reference real progress instead of generic encouragement.",
    architecture: "A Vite + React single-page app on Netlify. State is one JSON document mirrored in localStorage and Netlify Blobs behind a passphrase. A pure TypeScript engine (dates, planner, priority, scoring) is bundled once and shared by the browser and the scheduled Netlify Functions that send the morning and evening mail.",
    milestones: [
      "README: the two-phase programme, the engine and UI split, and how the mail pipeline is guarded against duplicate sends",
      "Extend verify-engine with cases for the 04:00 IST day rollover and plannedHits scoring",
      "Record a two-minute walkthrough: My Day, close the day, the evening mail that follows",
      "Capture one real week of planned-versus-closed numbers for the write-up (Metric needed)"
    ],
    testing: "The engine is pure, so scripts/verify-engine.mjs and tsc --noEmit run on every build, and the mail path has its own npm run test:mail. The UI is checked by hand at 375px and 1440px before a push.",
    deployment: "Push to main deploys to Netlify. Two scheduled functions run inside a fifteen-minute cron window, and a send log in Blobs makes a retry idempotent and stops a missed window from bursting later.",
    success: "Opened every morning and evening for the whole programme; every mail names what was planned and what closed; the send log shows no duplicate sends.",
    explain: "Why the engine is shared between the browser and the functions instead of re-implemented; why a mission day starts at 04:00 IST; how scoring planned work that got done replaced completed-over-planned, which once produced 800%; how the updatedAt timestamp decides which copy wins between a phone and a laptop."
  },
  {
    id: "proj-rag",
    name: "Production RAG Service",
    tagline: "A retrieval system with measured quality, not a demo.",
    status: "planned",
    why: "The flagship. Almost every AI Engineer job description maps onto this project, and the evaluation harness is what makes it credible rather than derivative.",
    stack: ["FastAPI", "PostgreSQL + pgvector", "Redis", "Docker", "LLM API"],
    headline: "Hybrid retrieval with reranking, and a measured hit-rate that improved from a stated baseline.",
    taskIds: ["ai-vector-1", "ai-retrieval-1", "ai-rerank-1", "ai-eval-1", "ai-eval-2", "ai-serve-1", "ai-serve-2"],
    problem: "Most RAG demos answer questions but cannot say how well. This service retrieves over a real document set and reports retrieval quality on a fixed question set, so a change to chunking or reranking is a measured decision rather than a feeling.",
    architecture: "FastAPI in front of PostgreSQL with pgvector for embeddings and Redis for caching and rate limits. Ingestion chunks and embeds documents; a query runs hybrid retrieval (vector plus keyword), a reranker, then the LLM call with citations. An evaluation harness replays the question set and writes hit-rate and faithfulness to a results table.",
    milestones: [
      "Ingest one real document set (the public 3GPP specs fit your domain) with the chunk size recorded per run",
      "Hybrid retrieval: vector search plus keyword search, merged into one ranked list",
      "Write a fixed evaluation set and measure recall@5 before adding a reranker",
      "Add a reranker, re-run the same set, keep both numbers side by side",
      "Serve it: a FastAPI endpoint with citations, timeouts and a per-request cost log",
      "Dockerise, deploy, and put the results table in the README"
    ],
    testing: "Unit tests on chunking and the merge step. The evaluation harness is the integration test: it runs on the same question set after every retrieval change and fails the pipeline when hit-rate drops below the last recorded run.",
    deployment: "Docker Compose for Postgres, Redis and the API; one image deployed to a small VM or free-tier host, with the evaluation run as a CI step before the image is promoted.",
    success: "A results table showing hit-rate before and after reranking on the same question set, and a deployed endpoint you can query live in an interview. Baseline and final numbers: Metric needed.",
    explain: "Why hybrid retrieval over pure vector search; how chunk size changed recall (Metric needed); what the reranker costs per query in latency (Metric needed); how the faithfulness check catches a hallucinated answer; what the service does when retrieval finds nothing relevant."
  },
  {
    id: "proj-agent",
    name: "AI + Backend Platform",
    tagline: "Auth, APIs, queues and an agent loop in one deployable system.",
    status: "planned",
    why: "Proves the combination the target role actually wants: an AI engineer who can also build the service around the model. Reuses the backend track directly.",
    stack: ["Django/DRF or FastAPI", "PostgreSQL", "Redis", "Celery", "Docker"],
    headline: "An agent with tool calling, persistent memory and a regression suite that gates deploys.",
    taskIds: ["be-auth-1", "be-celery-1", "be-redis-1", "ai-agent-1", "ai-agent-2", "ai-agent-3", "be-docker-1"],
    problem: "An agent that only runs in a notebook proves nothing about the system around it. This platform puts auth, background queues and an agent loop with tool calling into one deployable service, so the AI part is defended by ordinary backend engineering.",
    architecture: "Django/DRF or FastAPI with token auth and per-user scoping; PostgreSQL for users, conversations and tool-call logs; Redis plus Celery for long-running agent runs; an agent loop that calls typed tools, keeps memory per conversation and logs every step. Docker for the whole stack.",
    milestones: [
      "Auth and scoping: register, log in, tokens, one protected resource only its owner can read",
      "A Celery worker on Redis running one long job with retry and status polling",
      "Agent loop with two typed tools and a step limit; every tool call logged",
      "Persistent memory per conversation, stored in Postgres and scoped to the user",
      "A regression suite of recorded transcripts that must pass before a deploy",
      "Dockerised, deployed, README with an architecture diagram"
    ],
    testing: "API tests for auth and scoping; worker tests against a fake broker; for the agent, a recorded set of prompts with the tool calls they should produce, run in CI so a prompt change that breaks a tool path is caught before deploy.",
    deployment: "Docker Compose locally; a one-command deploy to a VM with health checks; secrets come from the environment only, never from the repository.",
    success: "A deployed URL where a logged-in user can start an agent run, watch it call tools and see the memory it kept, plus a CI run that blocks a deploy when a transcript fails. Run counts and latency: Metric needed.",
    explain: "Why agent runs go through Celery instead of executing inside the request; how tool inputs are validated and what the step and cost caps are; where memory lives and how it is scoped per user; how the regression suite stays honest when the model is non-deterministic."
  },
  {
    id: "proj-systems",
    name: "Telecom Observability Tool",
    tagline: "Systems and CI/CD depth applied to the domain you already know.",
    status: "planned",
    why: "The differentiator no generic AI candidate can copy. Turns two years of 4G/5G and Jenkins work into something reviewable, and gives every interview a story nobody else in the pipeline has.",
    stack: ["Python", "C/C++", "Linux", "Jenkins", "Metrics pipeline"],
    headline: "Telecom log and metric analysis with alerting, built on real domain knowledge.",
    taskIds: ["cs-net-1", "cs-os-3", "be-deploy-1"],
    problem: "Telecom stacks produce logs and KPI streams that take an experienced engineer to read. This tool ingests them, parses the protocol layers you already work with, and raises alerts that name the likely failure, in the one domain where you have context nobody else in the pipeline has.",
    architecture: "Python ingestion for logs and metrics, with a C/C++ parser on the hot path if volume demands it; a metrics pipeline into a time-series store; alert rules evaluated on a schedule with a written reason per rule; a Jenkins pipeline that builds, tests and packages it on Linux.",
    milestones: [
      "Define the log formats and KPIs it reads, using synthetic or anonymised samples only, never company data",
      "Parser and ingestion in Python, with a test corpus checked in",
      "Metrics pipeline and one dashboard",
      "Alert rules, each with a one-line reason it fires",
      "Jenkins pipeline: build, test, package",
      "README with the failure story it is built to catch"
    ],
    testing: "A fixed corpus of sample logs with known failures; every alert rule has a test proving it fires on its case and stays quiet on the rest. The C/C++ path gets a benchmark on Linux so the hand-off from Python is justified by a number (Metric needed).",
    deployment: "Packaged by Jenkins into a versioned artefact; runs as a systemd service on a Linux box; metrics scraped on an interval.",
    success: "Every failure in the test corpus is detected with a named reason, the false-alert rate on the quiet corpus is measured (Metric needed), and the README reads as a story an interviewer can follow.",
    explain: "Which protocol layers it parses and why those; how an alert is kept from firing on noise; where Python stops and C/C++ starts and what that bought (Metric needed); how the Jenkins pipeline is structured; how it relates to the KPI pod and ELK pipeline work from your job."
  }
];

// src/data/projects/shipped.ts
var SHIPPED_PROJECTS = [
  {
    id: "proj-voice",
    name: "AI Voice Caller",
    tagline: "A voice receptionist that serves more than one business from one deployment.",
    status: "shipped",
    why: "Shipped client work that covers the three things AI-engineer interviewers press on: isolation between tenants, a real-time latency budget, and retrieval grounded in the documents each customer supplies.",
    stack: ["Multi-tenant", "STT \u2192 LLM \u2192 TTS streaming", "RAG knowledge base"],
    headline: "A streaming speech-to-text, LLM and text-to-speech pipeline with a per-stage latency budget, isolated per tenant.",
    taskIds: ["proj-writeup"],
    problem: "Each business wants a receptionist that knows its own documents and answers in real time, with no data or load leaking between tenants.",
    architecture: "Tenant isolation at the data and configuration level; a streaming pipeline from speech-to-text into the LLM and out through text-to-speech, budgeted stage by stage; tenant documents indexed into a RAG knowledge base the LLM answers from.",
    milestones: [
      "Write down the latency budget per stage (STT, LLM, TTS) as measured on a real call, not estimated (Metric needed)",
      "Document the tenant isolation model: what is separated, where, and how a cross-tenant read is prevented",
      "Describe the ingestion path from tenant documents into the RAG knowledge base, and how a changed document is refreshed",
      "Record a short demo call and link it from the README",
      "Write the two-minute interview answer and say it out loud once"
    ],
    testing: "To write up: how isolation was checked across two tenants, and how end-to-end latency was measured on a real call. If the check was manual, write the manual plan down and say so.",
    deployment: "To write up: where it runs, how a new tenant is onboarded, and what a deploy touches.",
    success: "The write-up answers the three deep-dive prompts with evidence: isolation shown, the latency budget stated per stage (Metric needed), and the document-to-answer path drawn.",
    explain: "Multi-tenant isolation; the streaming STT \u2192 LLM \u2192 TTS latency budget; how tenant documents feed the RAG knowledge base."
  },
  {
    id: "proj-realestate",
    name: "Real Estate Listing Portal",
    tagline: "A listing portal with role-scoped access, background workers and WhatsApp lead capture.",
    status: "shipped",
    why: "Shipped client work that shows backend depth: a large relational schema, authorisation that is scoped rather than flat, and an asynchronous path from a WhatsApp message to a tracked lead.",
    stack: ["PostgreSQL, 48 tables", "Scoped RBAC", "Redis workers", "WhatsApp to leads"],
    headline: "A 48-table PostgreSQL schema with scoped RBAC, Redis workers, and WhatsApp messages that become leads.",
    taskIds: ["proj-writeup"],
    problem: "Different roles need different views of the same listings, and inbound WhatsApp messages have to become tracked leads without anyone copying them across by hand.",
    architecture: "A 48-table PostgreSQL schema; role-based access scoped to what each role may see and change; Redis-backed workers for background jobs; WhatsApp messages received and turned into lead records.",
    milestones: [
      "Draw the schema at the level of its main entities and explain why it needed 48 tables",
      "Document the RBAC model with one example per role of something it can and cannot do",
      "List what the Redis workers do and what happens when one fails mid-job",
      "Trace one WhatsApp message to a lead record, step by step",
      "Write the two-minute interview answer and say it out loud once"
    ],
    testing: "To write up: how the RBAC rules were tested across roles, and how the WhatsApp-to-lead path was verified end to end.",
    deployment: "To write up: where it runs, how migrations for a schema this size were applied safely, and how a worker is restarted.",
    success: "The write-up answers the deep-dive prompt with a drawn schema, a worked RBAC example, a worker failure story and one traced lead. Lead volume: Metric needed.",
    explain: "The 48-table PostgreSQL schema, scoped RBAC, Redis workers, and how WhatsApp messages become leads."
  },
  {
    id: "proj-vision",
    name: "Real Vision AI",
    tagline: "Object detection over many camera feeds on edge hardware, with LLM search over what was recorded.",
    status: "shipped",
    why: "Shipped client work that pairs a vision model with real deployment constraints: edge latency, many concurrent feeds, and a plain-language interface over recorded events.",
    stack: ["YOLOv8", "Edge NPU / GPU", "Many camera feeds", "LLM search over events"],
    headline: "YOLOv8 on edge NPU and GPU across many camera feeds, with an LLM that searches the recorded events.",
    taskIds: ["proj-writeup"],
    problem: "Many cameras produce more footage than anyone watches. Detection has to run on edge hardware inside a latency budget, and the events it records have to be searchable in plain language afterwards.",
    architecture: "YOLOv8 for detection, run on edge NPU or GPU; a feed layer that handles many camera streams at once; detected events recorded and made searchable through an LLM that queries the event log.",
    milestones: [
      "Write the reason YOLOv8 was chosen over the alternatives you considered",
      "Record measured latency per frame on the edge NPU and on the GPU (Metric needed)",
      "Document how many feeds one box handles and what degrades first (Metric needed)",
      "Describe how an LLM query maps to recorded events, with one worked example",
      "Write the two-minute interview answer and say it out loud once"
    ],
    testing: "To write up: how detection quality was checked on real footage, and how latency was measured on each device.",
    deployment: "To write up: what runs on the edge device, what runs elsewhere, and how a new camera is added.",
    success: "The write-up answers the four deep-dive prompts with evidence; latency and feed counts are measured numbers, not estimates (Metric needed until they are).",
    explain: "Why YOLOv8; latency on edge NPU/GPU; handling many camera feeds; how the LLM search over recorded events works."
  }
];

// src/data/tasks/projects.ts
var PROJECTS = [...PORTFOLIO_PROJECTS, ...SHIPPED_PROJECTS];
var PROJECT_TASKS = [
  {
    id: "proj-rag-ship",
    title: "Production RAG Service \u2014 deployed, documented, defensible",
    track: "project",
    priority: "P0",
    estMinutes: 600,
    careerValue: 10,
    difficulty: "advanced",
    proof: "project",
    targetRole: "ai-engineer",
    prereqs: ["ai-eval-1", "ai-serve-1"],
    interviewCritical: true,
    portfolioCritical: true,
    optional: false,
    rationale: "The single artefact most likely to carry an AI Engineer screen. Prioritise it over any additional course."
  },
  {
    id: "proj-agent-ship",
    title: "AI + Backend Platform \u2014 auth, queues, agent loop, deployed",
    track: "project",
    priority: "P1",
    estMinutes: 600,
    careerValue: 9,
    difficulty: "advanced",
    proof: "project",
    targetRole: "both",
    prereqs: ["ai-agent-1", "be-auth-1"],
    interviewCritical: false,
    portfolioCritical: true,
    optional: false
  },
  {
    id: "proj-systems-ship",
    title: "Telecom Observability Tool \u2014 the differentiator project",
    track: "project",
    priority: "P2",
    estMinutes: 480,
    careerValue: 8,
    difficulty: "advanced",
    proof: "project",
    targetRole: "sde",
    interviewCritical: false,
    portfolioCritical: true,
    optional: false,
    rationale: "High signal but lower urgency than the RAG service. Build it in Month 3 if the schedule holds."
  },
  {
    id: "proj-writeup",
    title: "Write each project up \u2014 problem, decisions, tradeoffs, measured result",
    track: "project",
    priority: "P0",
    estMinutes: 180,
    careerValue: 9,
    difficulty: "core",
    proof: "notes",
    targetRole: "both",
    interviewCritical: true,
    portfolioCritical: true,
    optional: false,
    rationale: "An unexplained project is worth roughly nothing in a loop. The write-up is what makes it usable in an interview answer."
  }
];

// src/data/tasks/systems.ts
var SYSTEMS_TASKS = [
  {
    id: "sys-conc-1",
    title: "Concurrency in C++ \u2014 threads, atomics, memory ordering",
    track: "systems",
    priority: "P1",
    estMinutes: 120,
    careerValue: 8,
    difficulty: "advanced",
    proof: "implement",
    targetRole: "sde",
    interviewCritical: true,
    portfolioCritical: false,
    optional: false,
    rationale: "Extends the C++ you already write. Memory ordering is where systems interviews separate users of threads from people who understand them."
  },
  {
    id: "sys-perf-1",
    title: "Profiling and debugging \u2014 perf, gdb, valgrind, strace",
    track: "systems",
    priority: "P1",
    estMinutes: 120,
    careerValue: 8,
    difficulty: "advanced",
    proof: "implement",
    targetRole: "sde",
    interviewCritical: false,
    portfolioCritical: true,
    optional: false,
    rationale: "Debugging stories are the most credible material in a behavioural round, and you generate them at work already."
  },
  {
    id: "sys-mem-1",
    title: "Memory layout, cache behaviour, false sharing",
    track: "systems",
    priority: "P2",
    estMinutes: 90,
    careerValue: 7,
    difficulty: "advanced",
    proof: "notes",
    targetRole: "sde",
    prereqs: ["sys-conc-1"],
    interviewCritical: true,
    portfolioCritical: false,
    optional: false
  },
  {
    id: "sys-sock-1",
    title: "Socket programming at depth \u2014 non-blocking I/O, epoll, timeouts",
    track: "systems",
    priority: "P1",
    estMinutes: 120,
    careerValue: 8,
    difficulty: "advanced",
    proof: "implement",
    targetRole: "sde",
    interviewCritical: false,
    portfolioCritical: true,
    optional: false,
    rationale: "Direct overlap with telecom stack work, and the foundation for explaining how any server actually handles concurrency."
  },
  {
    id: "sys-linux-1",
    title: "Linux internals \u2014 namespaces, cgroups, and what a container really is",
    track: "systems",
    priority: "P1",
    estMinutes: 90,
    careerValue: 8,
    difficulty: "advanced",
    proof: "notes",
    targetRole: "both",
    interviewCritical: true,
    portfolioCritical: false,
    optional: false,
    rationale: "Turns Docker from a tool you use into a mechanism you can explain \u2014 a common follow-up once you mention containers."
  }
];
var DEVOPS_TASKS = [
  {
    id: "ops-cicd-1",
    title: "Pipeline architecture \u2014 parallel stages, caching, artefact promotion",
    track: "devops",
    priority: "P1",
    estMinutes: 90,
    careerValue: 8,
    difficulty: "advanced",
    proof: "implement",
    targetRole: "both",
    interviewCritical: false,
    portfolioCritical: true,
    optional: false,
    rationale: "You already own Jenkins at work. Framing it as pipeline architecture rather than tool usage is what makes it resume-grade."
  },
  {
    id: "ops-k8s-1",
    title: "Kubernetes fundamentals \u2014 pods, services, deployments, probes",
    track: "devops",
    priority: "P2",
    estMinutes: 150,
    careerValue: 7,
    difficulty: "core",
    proof: "implement",
    targetRole: "both",
    prereqs: ["sys-linux-1"],
    interviewCritical: false,
    portfolioCritical: true,
    optional: false
  },
  {
    id: "ops-obs-1",
    title: "Observability \u2014 structured logs, metrics, traces, useful alerts",
    track: "devops",
    priority: "P1",
    estMinutes: 90,
    careerValue: 8,
    difficulty: "core",
    proof: "implement",
    targetRole: "both",
    interviewCritical: false,
    portfolioCritical: true,
    optional: false
  },
  {
    id: "ops-cloud-1",
    title: "Cloud fundamentals \u2014 compute, storage, networking, IAM, cost",
    track: "devops",
    priority: "P2",
    estMinutes: 120,
    careerValue: 7,
    difficulty: "core",
    proof: "notes",
    targetRole: "both",
    interviewCritical: false,
    portfolioCritical: false,
    optional: false
  }
];
var TELECOM_TASKS = [
  {
    id: "tel-arch-1",
    title: "4G/5G architecture \u2014 explain the full call flow end to end",
    track: "telecom",
    priority: "P1",
    estMinutes: 90,
    careerValue: 8,
    difficulty: "advanced",
    proof: "notes",
    targetRole: "sde",
    interviewCritical: true,
    portfolioCritical: false,
    optional: false,
    rationale: "Two years of this is your least copyable asset. Being able to narrate a call flow cleanly turns a job description line into a real differentiator."
  },
  {
    id: "tel-proto-1",
    title: "Protocol depth \u2014 the layers you touch, and the tradeoffs in each",
    track: "telecom",
    priority: "P2",
    estMinutes: 90,
    careerValue: 7,
    difficulty: "advanced",
    proof: "notes",
    targetRole: "sde",
    interviewCritical: false,
    portfolioCritical: false,
    optional: false
  },
  {
    id: "tel-story-1",
    title: "Three telecom engineering stories, written in STAR form",
    track: "telecom",
    priority: "P0",
    estMinutes: 90,
    careerValue: 9,
    difficulty: "core",
    proof: "notes",
    targetRole: "both",
    interviewCritical: true,
    portfolioCritical: false,
    optional: false,
    rationale: "Amazon runs behavioural rounds against its leadership principles and expects specific examples. Your hardest telecom debugs are the raw material \u2014 they just need to be written down before you need them."
  }
];

// src/data/tasks/mlops.ts
var MLOPS_TASKS = [
  {
    id: "ops-mlops-1",
    title: "MLOps lifecycle \u2014 maturity levels, and where your work actually sits",
    track: "ai",
    priority: "P1",
    estMinutes: 90,
    careerValue: 7,
    difficulty: "core",
    proof: "notes",
    targetRole: "ai-engineer",
    source: "5ME MLOps",
    interviewCritical: true,
    portfolioCritical: false,
    optional: false,
    rationale: "Reuses the CI/CD instincts you already own from Jenkins \u2014 same discipline, applied to a model instead of a build."
  },
  {
    id: "ops-mlops-2",
    title: "DVC \u2014 versioning datasets and models alongside code",
    track: "ai",
    priority: "P2",
    estMinutes: 90,
    careerValue: 6,
    difficulty: "core",
    proof: "implement",
    targetRole: "ai-engineer",
    source: "5ME MLOps",
    interviewCritical: false,
    portfolioCritical: true,
    optional: false
  },
  {
    id: "ops-mlops-3",
    title: "Model serving \u2014 batch vs real-time, FastAPI over Flask, containerised",
    track: "ai",
    priority: "P0",
    estMinutes: 150,
    careerValue: 9,
    difficulty: "advanced",
    proof: "implement",
    targetRole: "ai-engineer",
    source: "5ME MLOps",
    prereqs: ["be-fastapi-1"],
    interviewCritical: true,
    portfolioCritical: true,
    optional: false,
    rationale: "The question that separates someone who trained a model from someone who shipped one."
  },
  {
    id: "ops-llmops-1",
    title: "LLMOps vs MLOps \u2014 why LLM systems need their own lifecycle",
    track: "ai",
    priority: "P1",
    estMinutes: 90,
    careerValue: 8,
    difficulty: "advanced",
    proof: "notes",
    targetRole: "ai-engineer",
    source: "5ME LLMOps",
    interviewCritical: true,
    portfolioCritical: false,
    optional: false
  },
  {
    id: "ops-llmops-2",
    title: "LLM selection \u2014 open vs closed, context window, cost/performance tradeoff",
    track: "ai",
    priority: "P1",
    estMinutes: 90,
    careerValue: 8,
    difficulty: "core",
    proof: "notes",
    targetRole: "ai-engineer",
    source: "5ME LLMOps",
    interviewCritical: true,
    portfolioCritical: false,
    optional: false,
    rationale: "A live design question in most AI interviews: which model, and defend the choice on cost and latency, not preference."
  },
  {
    id: "ops-llmops-3",
    title: "Prompt management \u2014 versioning, templates, a prompt registry, regression tests",
    track: "ai",
    priority: "P1",
    estMinutes: 120,
    careerValue: 8,
    difficulty: "advanced",
    proof: "implement",
    targetRole: "ai-engineer",
    source: "5ME LLMOps",
    interviewCritical: false,
    portfolioCritical: true,
    optional: false,
    rationale: "Almost nobody does this, and it is exactly what makes an LLM system maintainable rather than a pile of strings."
  },
  {
    id: "ops-ft-1",
    title: "Fine-tuning \u2014 when to, and when prompting or RAG is the cheaper answer",
    track: "ai",
    priority: "P1",
    estMinutes: 90,
    careerValue: 8,
    difficulty: "advanced",
    proof: "notes",
    targetRole: "ai-engineer",
    source: "5ME Fine-Tuning",
    interviewCritical: true,
    portfolioCritical: false,
    optional: false
  },
  {
    id: "ops-ft-2",
    title: "PEFT, LoRA and QLoRA \u2014 the mechanism, not just the acronyms",
    track: "ai",
    priority: "P2",
    estMinutes: 150,
    careerValue: 7,
    difficulty: "advanced",
    proof: "notes",
    targetRole: "ai-engineer",
    source: "5ME Fine-Tuning",
    prereqs: ["ops-ft-1"],
    interviewCritical: false,
    portfolioCritical: false,
    optional: false
  },
  {
    id: "ops-sysdes-ai-1",
    title: "System design for AI systems \u2014 ingestion, indexing, serving, evaluation, cost",
    track: "ai",
    priority: "P0",
    estMinutes: 150,
    careerValue: 10,
    difficulty: "advanced",
    proof: "exercise",
    targetRole: "ai-engineer",
    source: "5ME System Design for AI",
    prereqs: ["ai-eval-1"],
    interviewCritical: true,
    portfolioCritical: false,
    optional: false,
    rationale: "The AI-role equivalent of a classic system design round, and the highest-leverage module in the whole bootcamp for your target."
  }
];

// src/data/tasks/phasing.ts
var PHASE_OVERRIDES = {
  // ---- phase 3: interview-level work, once the fundamentals are in ----
  "cs-sd-2": "m3",
  "cs-sd-3": "m3",
  "cs-sd-4": "m3",
  "cs-sd-5": "m3",
  "cs-sd-6": "m3",
  "cs-sd-7": "m3",
  "ai-sd-1": "m3",
  "ops-sysdes-ai-1": "m3",
  "dsa-timed-1": "m3",
  "dsa-revision-1": "m3",
  "cs-oop-2": "m3",
  // Flagship projects ship in phase 3 — they need the phase-2 skills first.
  "proj-rag-ship": "m3",
  "proj-agent-ship": "m3",
  "proj-systems-ship": "m3",
  // Java is interview optionality; it should never precede AI or DSA work.
  "java-1": "m3",
  "java-2": "m3",
  "java-3": "m3",
  "java-4": "m3",
  // Advanced LLMOps depth, once serving and evaluation exist.
  "ops-llmops-3": "m3",
  "ops-ft-1": "m3",
  "ops-ft-2": "m3",
  // ---- phase 4: execution only ----
  "dsa-amazon-1": "m4",
  "dsa-google-1": "m4",
  "proj-writeup": "m4",
  "tel-story-1": "m4"
};
function withPhasing(tasks) {
  return tasks.map((t2) => {
    const phase = PHASE_OVERRIDES[t2.id];
    return phase ? { ...t2, earliestPhase: phase } : { ...t2, earliestPhase: "m2" };
  });
}

// src/data/tasks/index.ts
var ALL_TASKS = withPhasing([
  ...AI_TASKS,
  ...MLOPS_TASKS,
  ...DSA_TASKS,
  ...DSA_META_TASKS,
  ...CS_TASKS,
  ...BACKEND_TASKS,
  ...JAVA_TASKS,
  ...REACT_TASKS,
  ...SYSTEMS_TASKS,
  ...DEVOPS_TASKS,
  ...TELECOM_TASKS,
  ...PROJECT_TASKS
]);
var byId = new Map(ALL_TASKS.map((t2) => [t2.id, t2]));
function taskById(id) {
  return byId.get(id);
}

// src/engine/priority.ts
var PRIORITY_BONUS = {
  P0: 45,
  P1: 25,
  P2: 8,
  P3: 0
};
var INTERVIEW_WEIGHT_BY_PHASE = {
  m1: 5,
  m2: 10,
  m3: 20,
  m4: 25
};
var PORTFOLIO_WEIGHT_BY_PHASE = {
  m1: 0,
  m2: 15,
  m3: 15,
  m4: 5
};
function unmetPrereqs(task, state) {
  if (!task.prereqs?.length) return [];
  return task.prereqs.filter((id) => state.tasks[id]?.status !== "done");
}
function scoreTask(task, ctx) {
  const reasons = [];
  const blockedBy = unmetPrereqs(task, ctx.state);
  const status = ctx.state.tasks[task.id]?.status ?? "todo";
  const add = (label, points) => {
    if (points !== 0) reasons.push({ label, points });
  };
  add("Career value", task.careerValue * 8);
  add(`Priority ${task.priority}`, PRIORITY_BONUS[task.priority]);
  if (task.interviewCritical) {
    add("Interview-critical", INTERVIEW_WEIGHT_BY_PHASE[ctx.phase.id]);
  }
  if (task.portfolioCritical) {
    add("Portfolio-critical", PORTFOLIO_WEIGHT_BY_PHASE[ctx.phase.id]);
  }
  if (status === "in_progress") add("Already in progress", 18);
  if (task.track === "dsa") {
    const hit = ctx.weakPatterns.find((p) => task.id.includes(`dsa-${p}-`));
    if (hit) add("Weak pattern \u2014 needs work", 30);
  }
  add("Time cost", -Math.round(task.estMinutes / 20));
  const phaseOrder = { m1: 1, m2: 2, m3: 3, m4: 4 };
  const earliest = task.earliestPhase ?? "m2";
  if (phaseOrder[earliest] > phaseOrder[ctx.phase.id]) {
    add(`Belongs to ${earliest.toUpperCase()}`, -70);
  }
  if (ctx.behindSchedule) {
    if (task.priority === "P2") add("Behind schedule \u2014 deprioritised", -25);
    if (task.priority === "P3") add("Behind schedule \u2014 shed", -60);
  }
  const score = reasons.reduce((sum, r) => sum + r.points, 0);
  return {
    task,
    score,
    reasons,
    blocked: blockedBy.length > 0,
    blockedBy
  };
}
function rankTasks(ctx) {
  return ALL_TASKS.filter((t2) => {
    const status = ctx.state.tasks[t2.id]?.status;
    return status !== "done" && status !== "skipped";
  }).map((t2) => scoreTask(t2, ctx)).filter((s) => !s.blocked).sort((a, b) => b.score - a.score);
}

// src/engine/dsa.ts
var DAY_MS = 864e5;
function daysBetween2(from, to) {
  return Math.round((parseDay(to).getTime() - parseDay(from).getTime()) / DAY_MS);
}
function patternStats(state) {
  const today = todayISO();
  const byPattern = /* @__PURE__ */ new Map();
  for (const a of state.dsa) {
    const list = byPattern.get(a.pattern) ?? [];
    list.push(a);
    byPattern.set(a.pattern, list);
  }
  return DSA_PATTERNS.map((pattern) => {
    const attempts = byPattern.get(pattern.id) ?? [];
    const solved = attempts.filter((a) => a.outcome === "solved").length;
    const hinted = attempts.filter((a) => a.outcome === "solved_with_hint").length;
    const failed = attempts.filter((a) => a.outcome === "failed").length;
    const uniqueProblems = new Set(attempts.map((a) => a.problem.toLowerCase().trim())).size;
    const accuracy = attempts.length === 0 ? 1 : solved / attempts.length;
    const avgMinutes = attempts.length === 0 ? 0 : Math.round(attempts.reduce((s, a) => s + a.minutes, 0) / attempts.length);
    const dates = attempts.map((a) => a.date).sort();
    const lastPracticed = dates.at(-1);
    const daysSincePractice = lastPracticed ? daysBetween2(lastPracticed, today) : 999;
    const coverage = Math.min(1, uniqueProblems / pattern.targetProblems);
    const inaccuracy = (1 - accuracy) * 45;
    const gap = (1 - coverage) * 35;
    const staleness = Math.min(20, daysSincePractice * 1.4);
    const weight = pattern.weight / 10;
    const weaknessScore = Math.round((inaccuracy + gap + staleness) * weight);
    return {
      pattern,
      attempts: attempts.length,
      solved,
      hinted,
      failed,
      accuracy,
      avgMinutes,
      uniqueProblems,
      lastPracticed,
      daysSincePractice,
      weaknessScore,
      coverage
    };
  }).sort((a, b) => b.weaknessScore - a.weaknessScore);
}
function weakPatternIds(state, count2 = 4) {
  return patternStats(state).filter((s) => s.weaknessScore > 25).slice(0, count2).map((s) => s.pattern.id);
}
function dsaTotals(state) {
  const all = state.dsa;
  const today = todayISO();
  const last7 = all.filter((a) => daysBetween2(a.date, today) < 7).length;
  const solvedClean = all.filter((a) => a.outcome === "solved").length;
  return {
    total: all.length,
    easy: all.filter((a) => a.difficulty === "easy").length,
    medium: all.filter((a) => a.difficulty === "medium").length,
    hard: all.filter((a) => a.difficulty === "hard").length,
    solvedClean,
    accuracy: all.length === 0 ? 0 : solvedClean / all.length,
    last7,
    avgMinutes: all.length === 0 ? 0 : Math.round(all.reduce((s, a) => s + a.minutes, 0) / all.length)
  };
}
function dsaStreak(state) {
  const days = new Set(state.dsa.map((a) => a.date));
  let streak = 0;
  const cursor = parseDay(todayISO());
  if (!days.has(todayISO())) cursor.setDate(cursor.getDate() - 1);
  for (; ; ) {
    const iso2 = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}-${String(cursor.getDate()).padStart(2, "0")}`;
    if (!days.has(iso2)) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

// src/engine/scoring.ts
function plannedHits(state, date) {
  const log = state.days[date];
  if (!log) return 0;
  const planned = new Set(log.planned);
  return log.completed.filter((id) => planned.has(id)).length;
}
function dayExtras(state, date) {
  const log = state.days[date];
  if (!log) return 0;
  const planned = new Set(log.planned);
  return log.completed.filter((id) => !planned.has(id)).length;
}
function dayScore(state, date) {
  const log = state.days[date];
  if (!log || log.planned.length === 0) return void 0;
  return Math.min(100, Math.round(plannedHits(state, date) / log.planned.length * 100));
}
function executionStreak(state, today = todayISO()) {
  let streak = 0;
  const startedOn = state.program.startedOn ?? today;
  for (let i = 0; i < 365; i += 1) {
    const date = addDays(today, -i);
    if (date < startedOn) break;
    const score = dayScore(state, date);
    if (score === void 0) {
      if (i === 0) continue;
      break;
    }
    if (score < 50) break;
    streak += 1;
  }
  return streak;
}
function isBehindSchedule(state) {
  const today = todayISO();
  const startedOn = state.program.startedOn ?? today;
  let planned = 0;
  let hits = 0;
  for (let i = 1; i <= 7; i += 1) {
    const date = addDays(today, -i);
    if (date < startedOn) break;
    const log = state.days[date];
    if (!log) continue;
    planned += log.planned.length;
    hits += plannedHits(state, date);
  }
  if (planned < 5) return false;
  return hits / planned < 0.5;
}

// src/engine/planner.ts
var RECALL_ID = "recall";
var MISSIONS_PER_DAY = 3;
var CARRY_LOOKBACK_DAYS = 7;
function isDone(state, id) {
  if (id === RECALL_ID) return true;
  const task = state.tasks[id]?.status;
  return Boolean(state.foundation[id]) || task === "done" || task === "skipped";
}
function carriedOver(state, date) {
  const out = /* @__PURE__ */ new Map();
  for (let i = 1; i <= CARRY_LOOKBACK_DAYS; i += 1) {
    const d = addDays(date, -i);
    const moved = Object.entries(state.dayEdits[d]?.moves ?? {}).filter(([, t2]) => t2 === TOMORROW).map(([id]) => id);
    for (const id of [...moved, ...state.days[d]?.planned ?? []]) {
      if (!out.has(id) && !isDone(state, id)) out.set(id, d);
    }
  }
  return out;
}
function nextFoundationMissions(state, date, recallMinutes = 0) {
  const carried = carriedOver(state, date);
  const doneToday = new Set(state.days[date]?.completed ?? []);
  const openToday = (id) => !state.foundation[id] || doneToday.has(id);
  const mission = ({ subject, milestone }) => ({
    kind: "foundation",
    subject,
    milestone,
    stream: streamOf(subject.tier),
    carriedFrom: carried.get(milestone.id)
  });
  const queue = (stream) => {
    const all = streamQueue(stream, openToday);
    return [...all.filter((x) => carried.has(x.milestone.id)), ...all.filter((x) => !carried.has(x.milestone.id))];
  };
  const ai = queue("ai");
  const dsa = queue("dsa");
  if (ai.length === 0 && dsa.length === 0) {
    return FOUNDATION_SUBJECTS.flatMap((subject) => subject.milestones.map((milestone) => ({ subject, milestone }))).filter((x) => openToday(x.milestone.id)).slice(0, MISSIONS_PER_DAY).map(mission);
  }
  const cap = streamCapacity(state, date);
  const budget = budgetsFor({ ai: Math.max(0, cap.ai - recallMinutes), dsa: cap.dsa }, ai.length > 0, dsa.length > 0);
  const minutes = (x) => x.milestone.estMinutes;
  return [
    ...budget.ai > 0 ? takeToFill(ai, minutes, budget.ai) : [],
    ...budget.dsa > 0 ? takeToFill(dsa, minutes, budget.dsa) : []
  ].map(mission);
}
function milestoneTitle(id) {
  for (const s of FOUNDATION_SUBJECTS) {
    const m = s.milestones.find((x) => x.id === id);
    if (m) return m.title;
  }
  return null;
}
function buildRecall(state, date) {
  const recent = [1, 3, 7].flatMap((n) => state.days[addDays(date, -n)]?.completed ?? []).filter((id, i, all) => all.indexOf(id) === i && milestoneTitle(id) !== null);
  let ids = recent.slice(0, 4);
  if (ids.length === 0) {
    const finished = streamQueue("ai", (id) => Boolean(state.foundation[id]));
    ids = finished.slice(-2).map((x) => x.milestone.id);
  }
  if (ids.length === 0) return null;
  const modules = ids.map((id) => milestoneTitle(id));
  return {
    id: RECALL_ID,
    title: `Revise first: ${modules.join(" \xB7 ")}`,
    modules,
    minutes: Math.min(30, 15 + 5 * modules.length)
  };
}
function nextTaskMissions(state, ctx) {
  const carried = carriedOver(state, ctx.date);
  const ranked = rankTasks({
    state,
    phase: ctx.phase,
    weakPatterns: weakPatternIds(state),
    behindSchedule: isBehindSchedule(state)
  });
  const ordered = [
    ...ranked.filter((s) => carried.has(s.task.id)),
    ...ranked.filter((s) => !carried.has(s.task.id))
  ];
  return ordered.slice(0, MISSIONS_PER_DAY).map((scored) => ({ kind: "task", scored, carriedFrom: carried.get(scored.task.id) }));
}
function buildDsaMission(state, ctx) {
  const target = state.settings.dsaTargetPerDay;
  const active = streamQueue("dsa", (id) => !state.foundation[id]).length === 0;
  if (ctx.isSunday) {
    return {
      headline: "Weekly timed set",
      note: "Three problems under time, no hints. Log your solve times \u2014 that number is the one that matters.",
      target: 3,
      active
    };
  }
  const weak = weakPatternIds(state, 1);
  if (weak.length > 0) {
    const stats = patternStats(state).find((s) => s.pattern.id === weak[0]);
    if (stats) {
      return {
        headline: `${stats.pattern.name} \u2014 ${target} problems`,
        pattern: stats.pattern.id,
        note: `Flagged as your weakest pattern. ${stats.uniqueProblems} of ${stats.pattern.targetProblems} covered so far.`,
        target,
        active
      };
    }
  }
  return {
    headline: `${target} problems, pattern-tagged`,
    note: "Then re-solve one older problem cold. Retention is the metric, not the running total.",
    target,
    active
  };
}
function buildPlan(state, day = currentDay()) {
  const ctx = dayContext(day);
  const gateOpen = gateStatus(state).unlocked;
  const recall = gateOpen || streamCapacity(state, ctx.date).ai < 100 ? null : buildRecall(state, ctx.date);
  const missions = gateOpen ? nextTaskMissions(state, ctx) : nextFoundationMissions(state, ctx.date, recall?.minutes ?? 0);
  const plannedIds = [
    ...recall ? [recall.id] : [],
    ...missions.map((m) => m.kind === "foundation" ? m.milestone.id : m.scored.task.id)
  ];
  return {
    ctx,
    gateOpen,
    missions,
    dsa: buildDsaMission(state, ctx),
    completedToday: state.days[ctx.date]?.completed ?? [],
    plannedIds,
    estimatedMinutes: (recall?.minutes ?? 0) + missions.reduce((sum, m) => sum + (m.kind === "task" ? m.scored.task.estMinutes : m.milestone.estMinutes), 0),
    carriedCount: missions.filter((m) => m.carriedFrom).length,
    recall
  };
}

// src/engine/dsa-sheet.ts
var TIER_RANK = { P0: 0, P1: 0, P2: 1, P3: 2 };
var SHEET = AMAZON_ITEMS.filter((i) => i.type === "lc" && !i.repeat).map((item, order) => ({ item, order })).sort((a, b) => TIER_RANK[a.item.tier] - TIER_RANK[b.item.tier] || a.order - b.order).map(({ item }) => item);
var sheetPart = (i) => TIER_RANK[i.tier] === 0 ? "core" : i.tier === "P2" ? "more" : "extra";
var sheetTopic = (i) => i.topic.replace(/^Full mock day \+ /i, "").replace(/\s*\+\s*(mock \d+|Bar Raiser rehearsal)$/i, "").replace(/^./, (c) => c.toUpperCase());
function sheetCandidates(state, date) {
  const completed = new Set(state.days[date]?.completed ?? []);
  const isLc = (i) => Boolean(i && i.type === "lc");
  const doneToday = SHEET.filter((i) => completed.has(`rev:${i.key}`));
  const due = revisionsDue(state, date).filter(isLc).filter((i) => !doneToday.includes(i));
  const fresh = SHEET.filter((i) => !state.amazon.items[i.key] || completed.has(i.key) && state.amazon.items[i.key]?.doneOn === date);
  return [...doneToday.map((item) => ({ item, revision: true })), ...due.map((item) => ({ item, revision: true })), ...fresh.map((item) => ({ item, revision: false }))];
}
function sheetProgress(state) {
  const logged = SHEET.filter((i) => state.amazon.items[i.key]);
  const core = SHEET.filter((i) => sheetPart(i) === "core");
  return {
    done: logged.length,
    total: SHEET.length,
    coreDone: core.filter((i) => state.amazon.items[i.key]).length,
    coreTotal: core.length,
    independent: logged.filter((i) => state.amazon.items[i.key]?.outcome === "independent").length
  };
}
function sheetCoreDate(state, today, week) {
  let left = SHEET.filter((i) => sheetPart(i) === "core" && !state.amazon.items[i.key]).reduce((n, i) => n + i.minutes, 0);
  if (left <= 0) return today;
  if (week.reduce((a, b) => a + b, 0) <= 0) return null;
  for (let d = 0; d < 7 * 52; d += 1) {
    left -= week[d % 7] ?? 0;
    if (left <= 0) return addDays(today, d);
  }
  return null;
}

// src/data/system-design.ts
var DESIGN_GROUP_LABEL = {
  method: "Method",
  basics: "Foundations",
  design: "Practice design",
  lld: "Low-level design"
};
var t = (id, group, tier, minutes, title, why, covers) => ({
  id: `sd-${id}`,
  title,
  group,
  minutes,
  tier,
  why,
  covers
});
var DESIGN_TOPICS = [
  t("method", "method", "P0", 45, "The design interview, step by step", "Every round is graded on structure as much as on the answer.", ["Functional and non-functional requirements", "Rough estimates", "API", "Data model", "High-level diagram", "Deep dive on one part", "Bottlenecks and trade-offs"]),
  t("estimate", "method", "P0", 45, "Back-of-the-envelope estimates", "Numbers decide between one server and a fleet; interviewers ask for them.", ["Requests per second from daily users", "Storage per year", "Bandwidth", "Latency numbers worth knowing", "Powers of two"]),
  t("web", "basics", "P0", 60, "How a request travels", "The vocabulary every other topic is written in.", ["DNS", "HTTP and HTTPS", "TCP versus UDP", "REST versus gRPC", "WebSockets and long polling"]),
  t("scale", "basics", "P0", 60, "Scaling a service", "The first move in almost every design.", ["Vertical versus horizontal scaling", "Stateless services", "Load balancers, L4 and L7", "Sessions and sticky routing"]),
  t("cache", "basics", "P0", 60, "Caching", "The cheapest large win in most systems, and a favourite deep dive.", ["Where: client, CDN, application, database", "Cache-aside, write-through, write-back", "Eviction: LRU, LFU, TTL", "Invalidation and stampedes"]),
  t("url", "design", "P0", 90, "Design a URL shortener", "The classic first design: IDs, storage, caching and redirects in one problem.", ["ID generation and collisions", "Read-heavy traffic and caching", "Redirect status codes", "Expiry and analytics"]),
  t("solid", "lld", "P0", 60, "OOP and SOLID, in Java", "LLD rounds open here; your Java DSA work makes it cheap now.", ["Encapsulation, inheritance, polymorphism", "Single responsibility to dependency inversion", "Composition over inheritance", "Interfaces and abstract classes"]),
  t("db", "basics", "P0", 75, "Databases", "The choice every design has to justify.", ["SQL versus NoSQL", "Indexes and query plans", "Transactions and isolation levels", "Normalisation and when to denormalise"]),
  t("replication", "basics", "P0", 45, "Replication", "How systems stay up and read fast.", ["Leader-follower", "Read replicas and replication lag", "Failover", "Multi-leader, briefly"]),
  t("sharding", "basics", "P0", 60, "Partitioning and consistent hashing", 'The answer to "what if it does not fit on one machine".', ["Range versus hash partitioning", "Consistent hashing", "Hot keys", "Rebalancing"]),
  t("ratelimit", "design", "P0", 75, "Design a rate limiter", "Small enough to finish, deep enough to probe distributed thinking.", ["Token bucket, leaky bucket, sliding window", "Where it sits: client, gateway, service", "A distributed counter", "What a limited client sees"]),
  t("patterns", "lld", "P0", 90, "Design patterns you will actually use", "Named patterns turn an LLD answer from code into design.", ["Strategy", "Factory", "Observer", "Singleton and its traps", "Builder", "Decorator"]),
  t("queues", "basics", "P0", 75, "Queues, pub/sub and Kafka basics", "Decoupling is the second move in most designs.", ["Queue versus pub/sub", "Kafka: topics, partitions, consumer groups", "At-least-once and idempotency", "Retries and dead-letter queues"]),
  t("feed", "design", "P0", 90, "Design a news feed", "Fan-out on write versus read is the trade-off interviewers love.", ["Posting and timeline reads", "Fan-out on write versus read", "Celebrity users", "Ranking, briefly"]),
  t("parking", "lld", "P0", 75, "LLD: parking lot", "The most common LLD warm-up.", ["Entities and relationships", "Spot allocation strategy", "Tickets and payment", "Class diagram, then code"]),
  t("chat", "design", "P0", 90, "Design a chat app", "Real-time delivery, presence and storage in one problem.", ["WebSocket connections at scale", "Message storage and ordering", "Delivery and read receipts", "Presence and last seen"]),
  t("lru", "lld", "P0", 60, "LLD: LRU cache", "Asked as DSA and as design; build it both ways.", ["HashMap plus doubly linked list", "Capacity and eviction", "Thread safety", "Generic types"]),
  t("cap", "basics", "P1", 45, "CAP, PACELC and consistency", "The trade-off language for every distributed answer.", ["CAP and what it really says", "PACELC", "Strong, eventual, read-your-writes", "Quorums"]),
  t("notify", "design", "P1", 90, "Design a notification system", "Queues, retries and third-party providers together.", ["Push, SMS and email providers", "Templates and user preferences", "Retries and rate limits", "Deduplication"]),
  t("reliability", "basics", "P1", 60, "Reliability patterns", "What separates a diagram from a system that survives a bad day.", ["Timeouts and retries with backoff", "Circuit breakers", "Bulkheads", "Graceful degradation"]),
  t("observability", "basics", "P1", 45, "Observability and SLOs", "Your production and CI work is real material here.", ["Logs, metrics, traces", "SLIs, SLOs, error budgets", "Alerting on symptoms", "Debugging a slow request"]),
  t("kv", "design", "P1", 90, "Design a distributed key-value store", "Replication, partitioning and consistency in one system.", ["Partitioning with consistent hashing", "Replication and quorums", "Conflict resolution", "Failure detection"]),
  t("elevator", "lld", "P1", 75, "LLD: elevator system", "State and scheduling in an object model.", ["States and transitions", "Request scheduling", "Multiple cars", "Extensibility"]),
  t("security", "basics", "P1", 45, "Security basics", "Expected in any API you draw.", ["Authentication versus authorisation", "OAuth 2 and OpenID Connect", "JWT and sessions", "TLS and secrets"]),
  t("typeahead", "design", "P1", 90, "Design search autocomplete", "Tries, top-k and caching under tight latency.", ["Trie and top-k", "Building the index offline", "Caching hot prefixes", "Personalisation, briefly"]),
  t("drive", "design", "P1", 90, "Design file storage and sync", "Blob storage, chunking and conflicts.", ["Chunking and deduplication", "Metadata versus blob storage", "Sync and conflicts", "Sharing and permissions"]),
  t("splitwise", "lld", "P1", 75, "LLD: expense sharing", "Clean models and a real algorithm.", ["Users, groups, expenses", "Split strategies", "Balance simplification", "Edge cases"]),
  t("storage", "basics", "P1", 45, "Object storage and CDNs", "Where large files live and how they reach users.", ["Object versus block storage", "Pre-signed URLs", "CDN caching and invalidation"]),
  t("booking", "lld", "P1", 75, "LLD: movie ticket booking", "Concurrency in an LLD: two people, one seat.", ["Shows, screens, seats", "Seat locking", "Payments and timeouts", "Concurrency control"]),
  t("txn", "basics", "P2", 60, "Distributed transactions", "For when one database is not the whole story.", ["Two-phase commit", "Sagas", "The outbox pattern", "Idempotent consumers"]),
  t("video", "design", "P2", 90, "Design video streaming", "Pipelines and delivery at scale.", ["Upload and transcoding pipeline", "Adaptive bitrate", "CDN delivery", "Metadata and search"]),
  t("ride", "design", "P2", 90, "Design ride sharing", "Location updates and matching.", ["Location ingestion", "Geospatial index", "Matching drivers", "Trip state"]),
  t("crawler", "design", "P2", 75, "Design a web crawler", "Queues, politeness and deduplication.", ["URL frontier", "Politeness and robots.txt", "Deduplication", "Distributed workers"]),
  t("ratelimit-lld", "lld", "P2", 60, "LLD: rate limiter class", "The same problem from the code side.", ["Interface design", "Token bucket class", "Thread safety", "Testing"]),
  t("vending", "lld", "P2", 60, "LLD: vending machine", "The State pattern, cleanly.", ["States and transitions", "Inventory", "Payment and change"]),
  t("search", "basics", "P3", 45, "Search basics", "An overview, for when a design needs search.", ["Inverted index", "Ranking overview", "Elasticsearch at a glance"]),
  t("geo", "basics", "P3", 45, "Geospatial indexing", "An overview for location-heavy designs.", ["Geohash", "Quadtrees", "Nearby search"])
];
var designTopic = (id) => DESIGN_TOPICS.find((x) => x.id === id);

// src/engine/extras.ts
var STORY_MINUTES = 30;
var OUTCOME_LABEL = { independent: "on your own", hint: "with a hint", solution: "from the solution" };
function roleMinutesOn(state, date, role) {
  return daySlots(scheduleSettingsFor(state, date), dayTypeFor(state, date), exerciseSlotFor(state, date)).filter((s) => s.study === role).reduce((n, s) => n + s.capacity, 0);
}
function sheetMinutesOn(state, date, dsaOpen = streamOpen(state, "dsa")) {
  const info = programInfo(state, date);
  if (info.started && info.phase === "amazon") return 0;
  return roleMinutesOn(state, date, "sheet") + (dsaOpen ? 0 : streamCapacity(state, date).dsa);
}
var storyTitle = (q) => q.split(":")[0]?.trim() ?? q;
function sheetExtras(state, date) {
  const minutes = sheetMinutesOn(state, date);
  if (!minutes) return [];
  const completed = new Set(state.days[date]?.completed ?? []);
  return takeByBudget(sheetCandidates(state, date), (p) => p.item.minutes, minutes).map(({ item, revision }) => {
    const log = state.amazon.items[item.key];
    const id = revision ? `rev:${item.key}` : item.key;
    const last = log?.history?.length ? log.history[log.history.length - 1] : void 0;
    const prior = revision && completed.has(id) ? last?.outcome : log?.outcome;
    return {
      id,
      key: item.key,
      revision,
      title: revision ? `Re-solve: ${item.title}` : item.title,
      minutes: item.minutes,
      kind: "sheet",
      context: revision ? "Cold re-solve" : "DSA sheet",
      reason: revision ? `Cold re-solve \xB7 first logged ${OUTCOME_LABEL[prior ?? ""] ?? "earlier"}; solve it again without looking` : `${item.tier} \xB7 ${sheetTopic(item)}${item.asked ? " \xB7 asked in a candidate report" : ""}`,
      done: completed.has(id)
    };
  });
}
function extrasFor(state, date) {
  const completed = new Set(state.days[date]?.completed ?? []);
  const designMin = roleMinutesOn(state, date, "design");
  const storyMin = roleMinutesOn(state, date, "stories");
  const design = designMin ? takeByBudget(DESIGN_TOPICS.filter((t2) => !state.foundation[t2.id] || completed.has(t2.id)), (t2) => t2.minutes, designMin) : [];
  const stories = storyMin ? takeByBudget(AMAZON_LP.filter((s) => !state.amazon.items[s.id] || completed.has(s.id)), () => STORY_MINUTES, storyMin) : [];
  return [
    ...sheetExtras(state, date),
    ...design.map((t2) => ({
      id: t2.id,
      title: t2.title,
      minutes: t2.minutes,
      kind: "design",
      context: "System design",
      reason: `${t2.tier} \xB7 ${DESIGN_GROUP_LABEL[t2.group]} \xB7 ${t2.why}`,
      done: Boolean(state.foundation[t2.id])
    })),
    ...stories.map((s) => ({
      id: s.id,
      title: storyTitle(s.q),
      minutes: STORY_MINUTES,
      kind: "story",
      context: "Stories",
      reason: `STAR story \xB7 ${s.p.join(", ")}`,
      done: Boolean(state.amazon.items[s.id])
    }))
  ];
}
function extraSlotItems(extras) {
  return extras.map(({ id, title, context, minutes, kind }) => ({ id, title, context, minutes, kind }));
}
function tickExtra(draft, item, done, date, plannedIds) {
  if (item.kind === "sheet") return;
  if (item.kind === "design") {
    if (done) draft.foundation[item.id] = true;
    else delete draft.foundation[item.id];
  } else if (done) {
    draft.amazon.items[item.id] ??= { doneOn: date, revisits: 0 };
  } else {
    delete draft.amazon.items[item.id];
  }
  const log = draft.days[date] ??= { planned: plannedIds, completed: [] };
  const set = new Set(log.completed);
  if (done) set.add(item.id);
  else set.delete(item.id);
  log.completed = [...set];
}

// src/engine/today-items.ts
var idOf = (m) => m.kind === "foundation" ? m.milestone.id : m.scored.task.id;
function applyMoves(state, date, work) {
  const moves = state.dayEdits[date]?.moves ?? {};
  const fromYesterday = state.dayEdits[addDays(date, -1)]?.moves ?? {};
  const off = (id) => moves[id] === TOMORROW;
  if (!work.items.some((i) => off(i.id) || fromYesterday[i.id] === TOMORROW)) return work;
  const items = work.items.filter((i) => !off(i.id)).map((i) => fromYesterday[i.id] === TOMORROW ? { ...i, carried: true } : i);
  const amazonPlanned = work.amazon?.planned.filter((p) => !off(p.id));
  return {
    ...work,
    items,
    ...work.amazon && amazonPlanned ? {
      amazon: {
        ...work.amazon,
        planned: amazonPlanned,
        plannedIds: work.amazon.plannedIds.filter((id) => !off(id)),
        totalMinutes: amazonPlanned.reduce((n, p) => n + p.minutes, 0)
      }
    } : {},
    ...work.general ? {
      general: {
        ...work.general,
        missions: work.general.missions.filter((m) => !off(idOf(m))),
        recall: work.general.recall && off(work.general.recall.id) ? null : work.general.recall,
        plannedIds: work.general.plannedIds.filter((id) => !off(id))
      }
    } : {},
    lecture: work.lecture.filter((l) => !off(l.milestone.id)),
    extras: work.extras.filter((e) => !off(e.id)),
    plannedIds: work.plannedIds.filter((id) => !off(id)),
    minutes: items.reduce((n, i) => n + i.minutes, 0),
    deferred: work.items.filter((i) => off(i.id)).map(({ id, title, minutes, context }) => ({ id, title, minutes, context }))
  };
}
function amazonSlotItems(plan) {
  return plan.planned.map((p) => ({
    id: p.id,
    title: p.revision ? `Re-solve cold: ${p.item.title}` : p.item.title,
    context: p.revision ? "Revision" : p.item.type === "lc" ? p.item.topic : p.item.kind,
    minutes: p.minutes,
    kind: p.revision ? "revision" : "amazon"
  }));
}
function generalSlotItems(plan) {
  const low = /* @__PURE__ */ new Set(["watch", "notes"]);
  const recall = plan.recall ? [{ id: plan.recall.id, title: plan.recall.title, context: "Revision", minutes: plan.recall.minutes, kind: "recall" }] : [];
  const missions = plan.missions.map(
    (m) => m.kind === "foundation" ? {
      id: m.milestone.id,
      title: m.milestone.title,
      context: m.subject.name,
      minutes: m.milestone.estMinutes,
      kind: m.stream === "dsa" ? "alpha" : "ai",
      carried: Boolean(m.carriedFrom)
    } : {
      id: m.scored.task.id,
      title: m.scored.task.title,
      context: m.scored.task.track,
      minutes: m.scored.task.estMinutes,
      kind: low.has(m.scored.task.proof) ? "course" : "build",
      carried: Boolean(m.carriedFrom)
    }
  );
  const dsa = plan.dsa.active ? [{ id: "dsa-today", title: plan.dsa.headline, context: "DSA", minutes: plan.dsa.target * 25, kind: "dsa" }] : [];
  return [...recall, ...missions, ...dsa];
}
function todayWork(state, date = todayISO()) {
  return applyMoves(state, date, withExtras(state, date, baseWork(state, date)));
}
function withExtras(state, date, work) {
  const extras = extrasFor(state, date);
  if (extras.length === 0) return work;
  const items = extraSlotItems(extras);
  return {
    ...work,
    items: [...work.items, ...items],
    extras,
    plannedIds: [...work.plannedIds, ...items.map((i) => i.id)],
    minutes: work.minutes + items.reduce((n, i) => n + i.minutes, 0)
  };
}
function baseWork(state, date) {
  const info = programInfo(state, date);
  if (info.phase === "amazon") {
    const amazon = buildAmazonDay(state, date);
    const lecture = amazon.mode === "interview-day" ? [] : lecturePlan(state, date);
    const lectureItems = lectureSlotItems(lecture);
    return {
      phase: info.started ? "amazon" : "not-started",
      items: [...amazonSlotItems(amazon), ...lectureItems],
      amazon,
      lecture,
      focus: amazon.focus,
      minutes: amazon.totalMinutes + lectureItems.reduce((n, i) => n + i.minutes, 0),
      plannedIds: [...amazon.plannedIds, ...lectureItems.map((i) => i.id)],
      deferred: [],
      extras: []
    };
  }
  const general = buildPlan(state, clampDay(dayForDate(date)));
  const items = generalSlotItems(general);
  const minutes = items.reduce((n, i) => n + i.minutes, 0);
  const lead = general.missions.find((m) => m.kind === "foundation" && m.stream === "ai") ?? general.missions[0];
  const focus = lead ? lead.kind === "foundation" ? `${lead.subject.name} \xB7 ${lead.milestone.title}` : lead.scored.task.title : "Roadmap";
  return {
    phase: "general",
    items,
    general,
    lecture: [],
    focus: `${focus} \xB7 ${formatHM(minutes)}`,
    minutes,
    plannedIds: general.plannedIds,
    deferred: [],
    extras: []
  };
}
function dayModeFor(state, date = todayISO()) {
  const info = programInfo(state, date);
  return info.phase === "general" ? "general" : "prep";
}

// src/engine/day-plan.ts
function scheduleFor(state, date, items) {
  return buildSchedule(
    scheduleSettingsFor(state, date),
    items,
    dayTypeFor(state, date),
    exerciseSlotFor(state, date),
    dayModeFor(state, date),
    dayEditFor(state, date)
  );
}
function slotsFor(state, date) {
  const blocks = daySlots(scheduleSettingsFor(state, date), dayTypeFor(state, date), exerciseSlotFor(state, date), dayModeFor(state, date));
  return applyDayEdit(blocks, dayEditFor(state, date));
}
function usualSlotsFor(state, date) {
  return daySlots(scheduleSettingsFor(state, date), dayTypeFor(state, date), exerciseSlotFor(state, date), dayModeFor(state, date));
}

// src/engine/focus.ts
function focusQueue(state, date) {
  const work = todayWork(state, date);
  const schedule = scheduleFor(state, date, work.items);
  const completed = new Set(state.days[date]?.completed ?? []);
  const crossed = new Set(state.days[date]?.missed ?? []);
  const prep = new Map((work.amazon?.planned ?? []).map((p) => [p.id, p]));
  const missions = new Map((work.general?.missions ?? []).map((m) => [m.kind === "foundation" ? m.milestone.id : m.scored.task.id, m]));
  const extras = new Map(work.extras.map((e) => [e.id, e]));
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  const add = (item, block) => {
    if (seen.has(item.id)) return;
    seen.add(item.id);
    const p = prep.get(item.id);
    const m = missions.get(item.id);
    const sheet = extras.get(item.id)?.kind === "sheet" ? amazonItem(extras.get(item.id)?.key ?? "") : void 0;
    const slug = p?.item.slug ?? sheet?.slug;
    const lesson = m?.kind === "foundation" ? m.milestone.link?.url : void 0;
    const lc = Boolean(p && p.item.type === "lc" || sheet?.type === "lc");
    const reason = p ? p.reason : extras.has(item.id) ? extras.get(item.id)?.reason ?? item.context : m ? m.kind === "foundation" ? `${m.subject.name} \xB7 ${m.carriedFrom ? "carried over" : "next in course order"}` : m.scored.reasons[0]?.label ?? "Ranked by the priority engine" : item.kind === "recall" ? "Revise first: write what you remember, then check" : item.context;
    out.push({
      id: item.id,
      title: item.title,
      minutes: item.totalMinutes ?? item.minutes,
      kind: item.kind,
      context: item.context,
      reason,
      ...lc && slug ? { url: lcUrl(slug) } : lesson ? { url: lesson } : {},
      lc,
      done: completed.has(item.id),
      missed: crossed.has(item.id) && !completed.has(item.id),
      ...block ? { block } : {}
    });
  };
  for (const slot of schedule.slots) for (const item of slot.items) add(item, { label: slot.label, start: slot.start, end: slot.end });
  for (const item of schedule.overflow) add(item);
  return out;
}
function focusElapsed(state, nowMs) {
  const s = state.focus;
  if (!s) return 0;
  const running = s.startedAt ? Math.max(0, Math.floor((nowMs - Date.parse(s.startedAt)) / 1e3)) : 0;
  return s.bankedSeconds + running;
}
function startFocus(draft, input, nowIso) {
  const s = draft.focus;
  if (s && s.itemId === input.itemId && s.date === input.date) {
    if (!s.startedAt) s.startedAt = nowIso;
    return;
  }
  draft.focus = { ...input, bankedSeconds: 0, startedAt: nowIso };
}
function pauseFocus(draft, nowMs) {
  const s = draft.focus;
  if (!s?.startedAt) return;
  s.bankedSeconds += Math.max(0, Math.floor((nowMs - Date.parse(s.startedAt)) / 1e3));
  delete s.startedAt;
}
function extendFocus(draft, seconds) {
  if (draft.focus) draft.focus.totalSeconds = Math.min(6 * 3600, draft.focus.totalSeconds + seconds);
}
function endFocus(draft, nowMs, outcome) {
  const s = draft.focus;
  if (!s) return 0;
  const minutes = Math.round(focusElapsed(draft, nowMs) / 60);
  if (minutes >= 1) {
    draft.deepWork.push({
      id: `dw-${nowMs}`,
      date: s.date,
      ...s.itemId ? { taskId: s.itemId } : {},
      label: s.label,
      plannedMinutes: Math.round(s.totalSeconds / 60),
      actualMinutes: minutes,
      outcome
    });
  }
  delete draft.focus;
  return minutes;
}
function completeFocusItem(draft, item, date, plannedIds, opts = {}) {
  const markDone = () => {
    const log = draft.days[date] ??= { planned: plannedIds, completed: [] };
    if (!log.completed.includes(item.id)) log.completed.push(item.id);
  };
  switch (item.kind) {
    case "amazon":
    case "revision":
    case "sheet": {
      const key = item.id.startsWith("rev:") ? item.id.slice(4) : item.id;
      logAmazonItem(draft, key, { ...item.lc ? { outcome: opts.outcome ?? "independent" } : {}, ...opts.minutes ? { minutes: opts.minutes } : {} }, date);
      return;
    }
    case "lecture":
      toggleLecture(draft, item.id, true, date, plannedIds);
      return;
    case "design":
    case "story":
      tickExtra(draft, { id: item.id, kind: item.kind }, true, date, plannedIds);
      return;
    case "ai":
    case "alpha":
      draft.foundation[item.id] = true;
      markDone();
      return;
    case "course":
    case "build":
      draft.tasks[item.id] = { ...draft.tasks[item.id], status: "done", completedOn: date };
      markDone();
      return;
    default:
      markDone();
  }
}

// src/engine/praise.ts
function statsFor(state, date) {
  const attempts = state.dsa.filter((a) => a.date === date);
  const runs = state.runs.filter((r) => r.date === date);
  const log = state.days[date];
  return {
    dsa: attempts.length,
    clean: attempts.filter((a) => a.outcome === "solved").length,
    runs: runs.length,
    km: Number(runs.reduce((n, r) => n + (r.km ?? 0), 0).toFixed(1)),
    focus: state.deepWork.filter((d) => d.date === date).reduce((n, d) => n + d.actualMinutes, 0),
    // Planned work closed. The raw tick count produced "cleared 24 of 3".
    completed: plannedHits(state, date),
    planned: log?.planned.length ?? 0,
    score: dayScore(state, date)
  };
}
function priorBest(state, date, pick2) {
  const dates = /* @__PURE__ */ new Set([
    ...state.dsa.map((a) => a.date),
    ...state.runs.map((r) => r.date),
    ...state.deepWork.map((d) => d.date),
    ...Object.keys(state.days)
  ]);
  let best = 0;
  for (const d of dates) {
    if (d >= date) continue;
    best = Math.max(best, pick2(statsFor(state, d)));
  }
  return best;
}
function buildPraise(state, date = todayISO()) {
  const today = statsFor(state, date);
  const yesterday = statsFor(state, addDays(date, -1));
  const wins = [];
  if (yesterday.dsa === 0 && today.dsa > 0) {
    wins.push({
      kind: "breakthrough",
      label: "DSA is off zero",
      detail: `Yesterday: nothing logged. Today: ${today.dsa}. Starting again is the hard part and you did it.`
    });
  }
  if (yesterday.focus === 0 && today.focus > 0) {
    wins.push({
      kind: "breakthrough",
      label: "Focused work is back",
      detail: `${today.focus} minutes of deep work after a day with none.`
    });
  }
  if (yesterday.runs === 0 && today.runs > 0) {
    wins.push({
      kind: "breakthrough",
      label: "Back to running",
      detail: `${today.km} km after a rest day.`
    });
  }
  if (yesterday.dsa > 0 && today.dsa > yesterday.dsa) {
    wins.push({
      kind: "improvement",
      label: "More DSA than yesterday",
      detail: `${yesterday.dsa} \u2192 ${today.dsa} problems.`
    });
  }
  if (today.score !== void 0 && yesterday.score !== void 0 && today.score > yesterday.score) {
    wins.push({
      kind: "improvement",
      label: "Better day than yesterday",
      detail: `${yesterday.score}% \u2192 ${today.score}% of what you planned.`
    });
  }
  if (yesterday.focus > 0 && today.focus > yesterday.focus) {
    wins.push({
      kind: "improvement",
      label: "Longer focus",
      detail: `${yesterday.focus} \u2192 ${today.focus} minutes.`
    });
  }
  const bestDsa = priorBest(state, date, (s) => s.dsa);
  if (today.dsa > 0 && today.dsa > bestDsa) {
    wins.push({
      kind: "best",
      label: "Most DSA in a single day",
      detail: `${today.dsa} problems \u2014 your highest yet.`
    });
  }
  const bestFocus = priorBest(state, date, (s) => s.focus);
  if (today.focus > 0 && today.focus > bestFocus) {
    wins.push({
      kind: "best",
      label: "Longest focused day",
      detail: `${today.focus} minutes \u2014 a new high.`
    });
  }
  const execStreak = executionStreak(state);
  const dsaDays = dsaStreak(state);
  if (dsaDays >= 3) {
    wins.push({
      kind: "consistency",
      label: `${dsaDays}-day DSA streak`,
      detail: dsaDays >= 14 ? "Two weeks unbroken. Consistency at this length is rarer than talent." : "Unbroken. This is the habit that compounds."
    });
  }
  if (today.score === 100 && today.planned > 0) {
    wins.push({
      kind: "best",
      label: "Cleared everything you planned",
      detail: `${today.completed} of ${today.planned}. A clean day.`
    });
  }
  const hasWins = wins.length > 0;
  let headline;
  let body;
  if (!hasWins) {
    if (today.completed === 0 && today.dsa === 0 && today.focus === 0) {
      headline = "Nothing logged today";
      body = "No praise for this one, because there is nothing to praise yet \u2014 and a message that congratulates you regardless would be worthless. Tomorrow, start with the smallest item on the list.";
    } else {
      headline = "Day logged";
      body = `${today.completed} of ${today.planned} closed, ${today.dsa} DSA, ${today.focus} focused minutes. Steady rather than standout \u2014 which is most days, and most days are what get you there.`;
    }
  } else if (wins.some((w) => w.kind === "breakthrough")) {
    headline = "You turned it around today";
    body = "Yesterday this was at zero. Today it is not. That restart is the single hardest move in a long plan, and you made it without anyone watching.";
  } else if (wins.some((w) => w.kind === "best")) {
    headline = "Best day so far";
    body = "Not just a good day \u2014 the best one yet. Note what was different about today, because that is the thing worth repeating.";
  } else if (execStreak >= 7) {
    headline = `${execStreak} days holding the line`;
    body = "A week of this is no longer motivation, it is a working system. Protect it.";
  } else {
    headline = "Better than yesterday";
    body = "The direction is right. Interview readiness is built from exactly this: a slightly better day, repeated.";
  }
  return {
    date,
    hasWins,
    headline,
    body,
    wins,
    score: today.score,
    yesterdayScore: yesterday.score
  };
}

// src/data/tough-lines.ts
var TOUGH_LINES = {
  fresh: [
    "New plan, clean slate. The first three days decide the habit; make every one of them full.",
    "Day one sets the tone for the whole switch. Do every block tonight, exactly as written.",
    "Nobody remembers the plan. They remember whether you followed it. Start tonight."
  ],
  strong: [
    "You did what you said you would. Keep it boring and daily; this is exactly how switches happen.",
    "Days of planned work, done. The version of you in February is being built right now.",
    "This is the standard. Not mood, not motivation: you showed up and closed the plan.",
    "Most people only talk about switching. You are doing the work every evening. Protect the streak.",
    "Clean days stack. One more tonight and the gap to your target gets visibly smaller.",
    "Strong run. Do not celebrate by skipping; celebrate by doing it again tonight.",
    "You are well ahead of the version of you that started on 29 Nov. Stay there.",
    "Your interviewer will never see these evenings, but you will feel them in the room. Keep going.",
    "This is what winning looks like up close: boring, daily, done. Do it again tomorrow and it becomes who you are.",
    "Every box ticked tonight is a question you will answer calmly in an interview. Same again tomorrow."
  ],
  steady: [
    "Half the plan done is half a switch. Close the other half tonight.",
    "Decent is not the target. The people who get the offer finished the whole list.",
    "You are moving, just not fast enough for 15 Jan. One more finished block tonight changes that.",
    "Good days and skipped blocks cancel out. Make tonight a full one.",
    "You know exactly which task you avoided. Start with that one.",
    "Close enough is how people stay in the same role for another year. Finish the set.",
    "The timetable is already written. Tonight, follow all of it, not the easy half."
  ],
  slipping: [
    "Your batchmates are interviewing this month. You gave yesterday\u2019s blocks away. Take tonight back.",
    "Tired is real. So is one more year in the same role because tired kept winning.",
    "Every skipped block is a question you will not be able to answer in an interview.",
    "Nobody is coming to rescue the 2027 version of you. Either you study tonight or you stay exactly here.",
    "The people you will compete with studied last night. That gap is yours to close, nobody else\u2019s.",
    "You promised yourself a switch. Yesterday you broke that promise. Keep the next one.",
    "Sleeping through 5:30 PM felt good for an hour. Staying stuck feels bad for a year.",
    "Your friends are moving ahead while you plan to start tomorrow. Start tonight.",
    "You are doing just enough to feel busy and not enough to change anything. That is the most expensive kind of tired.",
    "Half-days do not get offers. The candidate who beats you finished the whole list."
  ],
  off: [
    "This is what staying stuck looks like: same desk, same salary, same excuses, one more year.",
    "If tonight looks like yesterday, February looks exactly like November. Start the timer now.",
    "Nothing planned got done. The switch does not care how tired you were; it only counts what you did.",
    "Someone with your exact background is solving problems tonight. Next year they have the job you wanted.",
    "You wrote this plan yourself. Ignoring it is choosing to stay where you are.",
    "Excuses feel like rest. They are the reason nothing changes.",
    "Your switch date is fixed. Every empty evening makes it less likely, not later.",
    "Stop scrolling. Open the first task, timer on, twenty-five minutes. That is all tonight asks.",
    "Zero is not a bad day, it is a missing one. Every missing day moves you back in the queue for the job you want.",
    "The job, the phone and the excuses all got your time today. Your future got none.",
    "You told yourself you want to win. Today, you did not even play."
  ]
};
var NO_HISTORY_LINES = [
  "Block 1 went by with nothing ticked. The day is not over: open the next block on time.",
  "Nothing ticked yet today. One finished module before you sleep keeps this day honest.",
  "The first days set the habit. Take back the next block, not tomorrow."
];

// src/engine/missed.ts
function setMissed(draft, date, id, missed, plannedIds) {
  const log = draft.days[date] ??= { planned: plannedIds, completed: [] };
  const set = new Set(log.missed ?? []);
  if (missed) set.add(id);
  else set.delete(id);
  if (set.size > 0) log.missed = [...set];
  else delete log.missed;
}
function missedIds(state, date) {
  const log = state.days[date];
  const done = new Set(log?.completed ?? []);
  return new Set((log?.missed ?? []).filter((id) => !done.has(id)));
}
function dayMisses(state, date) {
  const log = state.days[date];
  if (!log) return 0;
  const done = new Set(log.completed);
  return log.planned.filter((id) => !done.has(id)).length;
}

// src/engine/accountability.ts
var ORDER = ["off", "slipping", "steady", "strong"];
var BLOCK1_END = 19 * 60 + 30;
function toneFromAvg(avg) {
  if (avg >= 75) return "strong";
  if (avg >= 50) return "steady";
  if (avg >= 20) return "slipping";
  return "off";
}
var dayIndex = (date) => Math.abs(daysBetween("2026-01-01", date));
function realityCheck(state, today, nowMinutes = null) {
  const startedOn = state.program.startedOn ?? today;
  const recent = [];
  let yesterdayLine = "";
  for (let i = 1; i <= 7 && recent.length < 3; i += 1) {
    const date = addDays(today, -i);
    if (date < startedOn) break;
    const score = dayScore(state, date);
    if (score === void 0) continue;
    if (recent.length === 0) {
      const log2 = state.days[date];
      yesterdayLine = `${plannedHits(state, date)} of ${log2?.planned.length ?? 0} planned done on your last day`;
    }
    recent.push(score);
  }
  const avg = recent.length ? Math.round(recent.reduce((a, b) => a + b, 0) / recent.length) : null;
  let tone = avg === null ? "fresh" : toneFromAvg(avg);
  const log = state.days[today];
  const planned = log?.planned.length ?? 0;
  const hits = plannedHits(state, today);
  const missed = missedIds(state, today).size;
  if (planned > 0 && hits >= planned) tone = "strong";
  else if (planned > 0 && hits === 0 && nowMinutes !== null && nowMinutes >= BLOCK1_END) {
    tone = tone === "off" || tone === "slipping" ? "off" : "slipping";
  } else if (missed > 0 && (tone === "strong" || tone === "fresh")) {
    tone = ORDER[Math.max(0, ORDER.indexOf(tone === "fresh" ? "steady" : tone) - 1)];
  }
  const streak = executionStreak(state, today);
  const pool = avg === null && tone !== "fresh" && tone !== "strong" ? NO_HISTORY_LINES : TOUGH_LINES[tone];
  const line = `${pool[dayIndex(today) % pool.length]}${stakes(state, today, tone, hits, planned)}`;
  const headline = tone === "fresh" ? "No finished day on record yet" : tone === "strong" && streak >= 2 ? `${streak} days in a row at 50% or more` : avg !== null ? `Last ${recent.length === 1 ? "day" : `${recent.length} days`}: ${avg}% of the plan done${yesterdayLine && tone !== "strong" ? ` \xB7 ${yesterdayLine}` : ""}` : "Today is what counts";
  return { tone, line, headline, avg, streak, today: { planned, hits, missed } };
}
function stakes(state, today, tone, hits, planned) {
  const mark = state.settings.twoYearMark;
  const daysToMark = mark ? daysBetween(today, mark) : null;
  const c1 = courseProgress(state, Math.max(1, dayForDate(today))).find((c) => c.tier === 1);
  const left = c1 && c1.status !== "done" ? c1.total - c1.done : null;
  const parts = [];
  if (daysToMark !== null && daysToMark > 0) parts.push(`${daysToMark} days to your two-year mark`);
  if (left !== null) parts.push(`${left} Apna modules left`);
  if (!parts.length) return "";
  const facts = parts.join(", ");
  if (tone === "strong") return planned > 0 && hits >= planned ? ` ${facts}, and today moved them.` : ` ${facts}. Keep closing.`;
  if (tone === "off" || tone === "slipping") return ` ${facts.charAt(0).toUpperCase()}${facts.slice(1)}. An empty evening spends one of those days for nothing.`;
  return "";
}

// src/data/health.ts
function stackHabits(names) {
  return [
    { id: "stack-am", label: names.stackMorning || "Morning supplement", when: "morning" },
    { id: "stack-run", label: names.stackAfterRun || "Protein shake after the run", when: "morning" },
    { id: "stack-pm", label: names.stackNight || "Night supplement with warm milk", when: "night" }
  ];
}

// src/engine/nudges.ts
var WINDOW = 15;
var FIRST_BLOCK_IDS = /* @__PURE__ */ new Set(["block1", "sat-a", "sun-a", "k-a", "k-one", "k-late"]);
var WAKE_IDS = /* @__PURE__ */ new Set(["wake", "sat-wake", "sun-wake"]);
var SHAKE_IDS2 = /* @__PURE__ */ new Set(["ready", "sat-breakfast", "sun-breakfast"]);
var CLOSE_IDS = /* @__PURE__ */ new Set(["block3", "sat-plan", "sun-prep", "k-plan", "k-late-plan"]);
function nudgesDue(state, now = /* @__PURE__ */ new Date()) {
  const date = todayISO(now);
  const info = programInfo(state, date);
  if (!info.started || info.upcoming) return [];
  const m = istMinutes(now);
  const clock = m < DAY_START_HOUR * 60 ? m + 1440 : m;
  const due = (hhmm3) => {
    const t2 = dayClock(hhmm3);
    return clock >= t2 && clock < t2 + WINDOW;
  };
  const work = todayWork(state, date);
  const slots = scheduleFor(state, date, work.items).slots;
  const completed = new Set(state.days[date]?.completed ?? []);
  const crossed = missedIds(state, date);
  const planned = state.days[date]?.planned.length || work.plannedIds.length;
  const hits = plannedHits(state, date);
  const sofar = planned ? ` \xB7 ${hits} of ${planned} done so far` : "";
  const out = [];
  const stack = stackHabits(state.settings);
  const tickedHabits = new Set(state.habits[date] ?? []);
  const night = stack[2]?.label ?? "Night supplement";
  for (const slot of slots) {
    if (slot.skipped) continue;
    if (slot.kind === "study" && slot.capacity > 0 && slot.study !== "office" && slot.study !== "review" && due(slot.start)) {
      const open = slot.items.filter((i) => !completed.has(i.id) && !crossed.has(i.id));
      if (open.length === 0) continue;
      const first = open[0]?.title ?? "";
      const more = open.length > 1 ? ` (+${open.length - 1} more)` : "";
      const body = FIRST_BLOCK_IDS.has(slot.id) ? `First: ${first}${more}. You're home and the hour is yours: phone in the other room, start now.` : `First: ${first}${more}. Phone in the other room${sofar}.`;
      out.push({ id: `start:${slot.id}`, title: `${formatClock(slot.start)} \xB7 ${slot.label}`, body, url: "/#/focus" });
    }
    if (FIRST_BLOCK_IDS.has(slot.id) && due(addMinutes(slot.start, WINDOW)) && hits === 0 && state.focus?.date !== date) {
      const rc = realityCheck(state, date, clock);
      out.push({ id: "nudge:idle", title: `${formatClock(slot.start)} has come and gone. Nothing is open.`, body: rc.line, url: "/#/focus" });
    }
    if (slot.kind === "move" && due(slot.start) && !sessionFor(state, date).done) {
      out.push({ id: "run", title: `Run time \xB7 ${formatClock(slot.start)}`, body: `${sessionFor(state, date).session.name}. Shoes on, then log the km.`, url: "/#/fitness" });
    }
    if (WAKE_IDS.has(slot.id) && due(slot.start) && !tickedHabits.has("stack-am")) {
      out.push({ id: "stack:am", title: `${stack[0]?.label ?? "Morning supplement"} \xB7 water first`, body: "Then shoes on. Tick it on Fitness so the streak counts.", url: "/#/fitness" });
    }
    if (SHAKE_IDS2.has(slot.id) && due(slot.start) && !tickedHabits.has("stack-run")) {
      out.push({ id: "stack:run", title: `${stack[1]?.label ?? "Protein shake"} now`, body: "Within half an hour of the run, then a protein-first breakfast.", url: "/#/fitness" });
    }
    if (CLOSE_IDS.has(slot.id) && due(slot.start)) {
      const rc = realityCheck(state, date, clock);
      const milk = tickedHabits.has("stack-pm") ? "" : `${night}, then `;
      out.push({ id: "close", title: planned ? `${hits} of ${planned} done today` : "The day is closing", body: `${rc.line} ${milk}log today, write tomorrow\u2019s line and arm the alarm.`, url: "/#/home" });
    }
  }
  return out;
}
function addMinutes(hhmm3, n) {
  const [h, m] = hhmm3.split(":").map(Number);
  const t2 = ((h ?? 0) * 60 + (m ?? 0) + n) % 1440;
  return `${String(Math.floor(t2 / 60)).padStart(2, "0")}:${String(t2 % 60).padStart(2, "0")}`;
}

// src/engine/time-split.ts
var SHARES = {
  watch: [0.6, 0.15],
  notes: [0.55, 0.2],
  implement: [0.4, 0.15],
  exercise: [0.35, 0.15],
  checkpoint: [0.25, 0.15],
  project: [0.15, 0.1]
};
var round5 = (n) => Math.max(5, Math.round(n / 5) * 5);
function timeSplit(minutes, proof) {
  const [w, n] = SHARES[proof] ?? [0.4, 0.15];
  const watch = round5(minutes * w);
  const notes = round5(minutes * n);
  return { watch, notes, practice: Math.max(0, minutes - watch - notes) };
}

// src/engine/switch-plan.ts
var APPLY_DAYS = 21;
var PHASE_COPY = {
  build: {
    title: "Build the skills",
    aim: "Close both courses and the P0 system design topics. No new course until they are done.",
    steps: [
      { id: "sw-notice", text: "Find your notice period in your offer letter. Recruiters ask it on the first call, and it sets your earliest joining date." },
      { id: "sw-wins", text: "Start a wins file: every Friday, one line on what you shipped or fixed at work, with the number if there is one." },
      { id: "sw-github", text: "Every course project on GitHub, each with a README that says what it does and how to run it." }
    ]
  },
  package: {
    title: "Package them",
    aim: "Two STAR stories every Sunday at 9:00 PM, the r\xE9sum\xE9 and your profile. The courses keep running.",
    steps: [
      { id: "sw-resume", text: "A one-page r\xE9sum\xE9 where every line is a result. Where a number is missing, write Metric needed and go and find it." },
      { id: "sw-profile", text: "LinkedIn and Naukri updated, with open-to-work visible to recruiters only." },
      { id: "sw-targets", text: "A list of 25 companies you would join, with one person at each who could refer you." }
    ]
  },
  apply: {
    title: "Apply",
    aim: "Two years in your current role from day one. Referrals first; the daily plan keeps you sharp between calls.",
    steps: [
      { id: "sw-referrals", text: "Ask for referrals first; apply directly only where you have none." },
      { id: "sw-mocks", text: "Two mock interviews before the first real round: one DSA, one design." },
      { id: "sw-tracker", text: "Every application logged under Projects, Applications, with its stage." }
    ]
  },
  interview: {
    title: "Interview and close",
    aim: "Rounds, debriefs and offers. Keep the daily plan going until you sign.",
    steps: [
      { id: "sw-debrief", text: "Within an hour of every round, write the questions down and re-solve what you missed." },
      { id: "sw-offer", text: "Every offer in writing before you resign; compare base, variable pay and joining date side by side." }
    ]
  }
};
function switchPhases(state, today) {
  const { twoYearMark: mark, storiesFrom } = state.settings;
  const pack = storiesFrom < mark ? storiesFrom : addDays(mark, -7);
  const begun = state.program.generalStartedOn ?? state.program.startedOn ?? today;
  const buildFrom = begun < pack ? begun : addDays(pack, -1);
  const applyTo = addDays(mark, APPLY_DAYS - 1);
  const target = TARGET_DATE > applyTo ? TARGET_DATE : addDays(applyTo, 14);
  const span3 = {
    build: [buildFrom, addDays(pack, -1)],
    package: [pack, addDays(mark, -1)],
    apply: [mark, applyTo],
    interview: [addDays(applyTo, 1), target]
  };
  return Object.keys(PHASE_COPY).map((id) => ({ id, from: span3[id][0], to: span3[id][1], ...PHASE_COPY[id] }));
}
function switchPlan(state, today) {
  const phases = switchPhases(state, today);
  const first = phases[0];
  const current = phases.find((p) => today >= p.from && today <= p.to) ?? (first && today < first.from ? first : null);
  const steps = phases.flatMap((p) => p.steps);
  return {
    mark: state.settings.twoYearMark,
    daysToMark: daysBetween(today, state.settings.twoYearMark),
    phases,
    current,
    stepsDone: steps.filter((s) => state.switchSteps[s.id]).length,
    stepsTotal: steps.length
  };
}
function setSwitchStep(draft, id, done, date) {
  if (done) draft.switchSteps[id] = date;
  else delete draft.switchSteps[id];
}
function switchLine(state, today) {
  const plan = switchPlan(state, today);
  if (!plan.current) return null;
  const d = plan.daysToMark;
  const when = d > 1 ? `${d} days to two years in your current role (${formatShort(plan.mark)})` : d === 1 ? "Two years in your current role tomorrow" : d === 0 ? "Two years in your current role today" : `Two years in your current role since ${formatShort(plan.mark)}`;
  return `${when}. Now: ${plan.current.title.toLowerCase()}, to ${formatShort(plan.current.to)}.`;
}
function storiesBefore(state, date) {
  let minutes = 0;
  let d = state.settings.storiesFrom;
  for (let i = 0; i < 400 && d < date; i += 1, d = addDays(d, 1)) minutes += roleMinutesOn(state, d, "stories");
  return Math.floor(minutes / STORY_MINUTES);
}
var COURSE1_TIER = 1;
var ALPHA_TIER = 0;
function switchForecast(state, today) {
  const courses = courseProgress(state, dayForDate(today));
  const eta = (tier) => {
    const c = courses.find((x) => x.tier === tier);
    return c?.status === "done" ? { done: true, date: today } : { done: false, date: c?.etaDate ?? null };
  };
  const dsaOpen = streamOpen(state, "dsa");
  const week = Array.from({ length: 7 }, (_, i) => sheetMinutesOn(state, addDays(today, i), dsaOpen));
  const sheetDate = sheetCoreDate(state, today, week);
  const design = designForecast(state, today, courses);
  return {
    course1: eta(COURSE1_TIER),
    alpha: eta(ALPHA_TIER),
    sheetCore: { done: sheetDate === today, date: sheetDate },
    designP0: { done: design.p0Done === design.p0Total, date: design.p0Date }
  };
}
var FORECAST_DAYS = 7 * 52;
function designForecast(state, today, courses = courseProgress(state, dayForDate(today))) {
  const c1 = courses.find((c) => c.tier === COURSE1_TIER);
  const apnaEnds = c1 && c1.status !== "done" ? c1.etaDate : null;
  const closed = apnaEnds ? withCourseClosed(state, COURSE1_TIER) : state;
  const minutes = Array.from({ length: FORECAST_DAYS }, (_, i) => {
    const date = addDays(today, i);
    return roleMinutesOn(apnaEnds && date > apnaEnds ? closed : state, date, "design");
  });
  const weekOf = (from) => minutes.slice(from, from + 7).reduce((a, b) => a + b, 0);
  const weekly = weekOf(0);
  const fullFrom = apnaEnds ? addDays(apnaEnds, 1) : null;
  const weeklyFull = fullFrom ? Array.from({ length: 7 }, (_, i) => roleMinutesOn(closed, addDays(fullFrom, i), "design")).reduce((a, b) => a + b, 0) : weekly;
  const isOpen = (id) => !state.foundation[id];
  const open = DESIGN_TOPICS.filter((t2) => isOpen(t2.id));
  const lastP0 = open.map((t2) => t2.tier).lastIndexOf("P0");
  const minutesTo = (n) => open.slice(0, n).reduce((a, t2) => a + t2.minutes, 0);
  const dateAfter = (need) => {
    if (need <= 0) return today;
    let left = need;
    for (let i = 0; i < FORECAST_DAYS; i += 1) {
      left -= minutes[i] ?? 0;
      if (left <= 0) return addDays(today, i);
    }
    return null;
  };
  const p0 = DESIGN_TOPICS.filter((t2) => t2.tier === "P0");
  return {
    done: DESIGN_TOPICS.length - open.length,
    total: DESIGN_TOPICS.length,
    p0Done: p0.filter((t2) => !isOpen(t2.id)).length,
    p0Total: p0.length,
    weekly,
    fullFrom: weeklyFull !== weekly ? fullFrom : null,
    weeklyFull,
    p0Date: dateAfter(minutesTo(lastP0 + 1)),
    allDate: dateAfter(minutesTo(open.length))
  };
}

// src/engine/alarm.ts
var RING_WINDOW = 60;
var alarmMs = (a) => Date.parse(`${a.date}T${a.time}:00+05:30`);
function weekendShift(settings) {
  if (!settings.wakeTime || !settings.weekendWakeTime) return 0;
  return Math.max(0, toMinutes(settings.weekendWakeTime) - toMinutes(settings.wakeTime));
}
var hhmm2 = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
function alarmTimesOn(settings, date) {
  const shift = isWeekend(date) ? weekendShift(settings) : 0;
  const times = settings.alarmTimes.map((t2) => shift && toMinutes(t2) < 12 * 60 ? hhmm2(Math.min(toMinutes(t2) + shift, 12 * 60 - 1)) : t2);
  return [...new Set(times)].sort();
}
function occurrences(settings, now, extra) {
  const today = istDateISO(now);
  const daily = [addDays(today, -1), today, addDays(today, 1)].flatMap((date) => alarmTimesOn(settings, date).map((time) => ({ date, time })));
  return [...daily, ...extra].sort((a, b) => alarmMs(a) - alarmMs(b));
}
function handled(a, wake) {
  const t2 = toMinutes(a.time);
  return (wake[a.date] ?? []).some((w) => {
    const from = toMinutes(w.alarm);
    const up = toMinutes(w.at) + (toMinutes(w.at) < from ? 1440 : 0);
    return from <= t2 && t2 <= up + RING_WINDOW;
  });
}
function dueAlarm(settings, wake, now = /* @__PURE__ */ new Date(), extra = []) {
  const ms = now.getTime();
  const ringing = occurrences(settings, now, extra).filter((a) => {
    const at = alarmMs(a);
    return at <= ms && ms <= at + RING_WINDOW * 6e4 && !handled(a, wake);
  });
  return ringing.pop() ?? null;
}
function nextAlarm(settings, wake, now = /* @__PURE__ */ new Date(), extra = []) {
  const ms = now.getTime();
  return occurrences(settings, now, extra).find((a) => alarmMs(a) > ms && !handled(a, wake)) ?? null;
}
function upcomingAlarms(settings, wake, now = /* @__PURE__ */ new Date(), extra = []) {
  const ms = now.getTime();
  return occurrences(settings, now, extra).filter((a) => alarmMs(a) > ms && alarmMs(a) - ms <= 36 * 36e5 && !handled(a, wake));
}
var minutesUntil = (alarm, now = /* @__PURE__ */ new Date()) => Math.max(0, Math.ceil((alarmMs(alarm) - now.getTime()) / 6e4));
function alarmIn(minutes, now = /* @__PURE__ */ new Date()) {
  const at = new Date(Math.round((now.getTime() + minutes * 6e4) / 6e4) * 6e4);
  return { date: istDateISO(at), time: istClock(at) };
}
function makePuzzle(rand = Math.random) {
  const int = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
  const kind = int(0, 2);
  if (kind === 0) {
    const a2 = int(12, 69);
    const b2 = int(12, 29);
    return { text: `${a2} + ${b2}`, answer: a2 + b2 };
  }
  if (kind === 1) {
    const a2 = int(41, 98);
    const b2 = int(12, a2 - 11);
    return { text: `${a2} \u2212 ${b2}`, answer: a2 - b2 };
  }
  const a = int(3, 9);
  const b = int(6, 14);
  return { text: `${a} \xD7 ${b}`, answer: a * b };
}
var CLOSERS = [
  "You did the hardest part already. You got up.",
  "This is how the switch gets built: one promise kept at a time.",
  "Up on time. The people moving ahead start exactly like this.",
  "Water, shoes, out the door. Go.",
  "Same promise as yesterday. Keep it."
];
var dayIndex2 = (date) => Number(date.replace(/-/g, "")) % CLOSERS.length;
var spoken = (title) => title.replace(/\s*\(\d+\)\s*$/, "");
var greeting = (at) => {
  const m = toMinutes(at);
  return m < 12 * 60 ? "Good morning" : m < 17 * 60 ? "Good afternoon" : "Good evening";
};
function wakeLine(state, date, at) {
  const name = state.settings.name || "Ruturaj";
  const info = programInfo(state, date);
  const live = info.started && !info.upcoming;
  const slots = slotsFor(state, date);
  const first = todayWork(state, date).items.find((i) => i.kind !== "recall");
  const parts = [`${greeting(at)}, ${name}. You're up at ${formatClock(at)}.`];
  if (toMinutes(at) < 12 * 60) {
    const run = slots.find((s) => s.kind === "move");
    const block1 = slots.find((s) => s.kind === "study" && s.capacity > 0 && s.study !== "office");
    parts.push(
      `${live ? `Day ${info.day}. ` : ""}${run ? `Run at ${formatClock(run.start)}` : "Move first"}${block1 ? `, then block one at ${formatClock(block1.start)}` : ""}${first ? `: ${spoken(first.title)}` : ""}.`
    );
  } else {
    const next = slots.find((s) => s.kind !== "sleep" && dayClock(s.start) >= dayClock(at));
    if (next) parts.push(`Next: ${next.label.split(" \u2014 ")[0]} at ${formatClock(next.start)}.`);
  }
  const streak = live ? executionStreak(state, date) : 0;
  if (streak >= 2) parts.push(`${streak} days in a row. Make it ${streak + 1}.`);
  parts.push(CLOSERS[dayIndex2(date)] ?? "");
  return parts.filter(Boolean).join(" ");
}
function bellLine(state, date) {
  const slots = slotsFor(state, date);
  const block1 = slots.find((s) => s.kind === "study" && s.capacity > 0 && s.study !== "office");
  if (!block1) return null;
  const first = todayWork(state, date).items.find((i) => i.kind !== "recall");
  return `It's ${formatClock(block1.start)}. Block one${first ? `: ${spoken(first.title)}` : ""}. Phone in the other room. Let's go.`;
}
function logWake(draft, alarm, at, puzzles) {
  const list = draft.wake[alarm.date] ??= [];
  list.push({ at, alarm: alarm.time, puzzles });
}

// src/engine/voice.ts
var FEMALE = [
  "isha",
  "veena",
  "ava",
  "zoe",
  "samantha",
  "allison",
  "susan",
  "karen",
  "moira",
  "tessa",
  "serena",
  "kate",
  "fiona",
  "victoria",
  "microsoft neerja",
  "microsoft heera",
  "microsoft aria",
  "microsoft jenny",
  "microsoft zira",
  "google uk english female",
  "google us english"
];
var MALE = [
  "rishi",
  "daniel",
  "alex",
  "aaron",
  "arthur",
  "gordon",
  "lee",
  "oliver",
  "tom",
  "fred",
  "ralph",
  "albert",
  "eddy",
  "reed",
  "rocko",
  "grandpa",
  "junior",
  "nathan",
  "evan",
  "microsoft david",
  "microsoft mark",
  "microsoft ravi",
  "microsoft prabhat",
  "google uk english male"
];
var NOVELTY = /bahh|bells|boing|bubbles|cellos|jester|organ|superstar|trinoids|whisper|wobble|zarvox|bad news|good news|grandma|flo\b|sandy|shelley/i;
function voiceScore(v) {
  const name = v.name.toLowerCase();
  if (!v.lang.toLowerCase().startsWith("en")) return -1e3;
  if (NOVELTY.test(name)) return -800;
  const female = FEMALE.findIndex((f) => name.startsWith(f) || name.includes(f));
  const male = MALE.some((m) => name.startsWith(m) || name.includes(m));
  let score = female >= 0 ? 200 - female * 4 : 0;
  if (male) score -= 500;
  if (/premium|enhanced|natural|neural/i.test(name)) score += 60;
  if (v.lang === "en-IN") score += 15;
  else if (v.lang === "en-GB" || v.lang === "en-US") score += 5;
  return score;
}
function pickVoice(voices, preferred = "") {
  const chosen = preferred ? voices.find((v) => v.name === preferred) : void 0;
  if (chosen) return chosen;
  return [...voices].filter((v) => voiceScore(v) > -1e3).sort((a, b) => voiceScore(b) - voiceScore(a))[0];
}

// src/lib/one-off.ts
var ONE_OFFS = [
  {
    // Thu 3 Dec 2026, Day 1: the alarm was too soft to wake him, so no run this
    // morning; a company dinner from 7 PM, back by 9 PM for block 2 and the walk.
    id: "2026-12-03-company-dinner",
    date: "2026-12-03",
    apply: (d) => {
      d.exerciseOverrides["2026-12-03"] = "rest";
      d.dayEdits["2026-12-03"] = { ...d.dayEdits["2026-12-03"] ?? {}, busy: { start: "19:00", end: "21:00", label: "Company dinner" } };
    }
  },
  {
    // 3 Dec 2026: surprise prep came back on his phone (an untouched copy was wiped on
    // update, and Start Day 1 then started prep). He wants the courses: pause prep
    // again, every log kept, and keep Day 1 on 3 Dec.
    id: "2026-12-03-courses-not-prep",
    date: "2026-12-31",
    apply: (d) => {
      const p = d.program;
      if (!p.startedOn) return;
      if (p.phase === "amazon") {
        p.phase = "general";
        p.amazonPausedOn = todayISO();
      }
      if (p.startedOn > EPOCH_DAY1) p.startedOn = EPOCH_DAY1;
      if (!p.generalStartedOn || p.generalStartedOn > EPOCH_DAY1) p.generalStartedOn = p.startedOn;
    }
  }
];
function pendingOneOffs(state, today, list = ONE_OFFS) {
  return list.filter((o) => !state.applied.includes(o.id) && today <= o.date);
}
function applyOneOffs(draft, pending) {
  for (const o of pending) {
    if (draft.applied.includes(o.id)) continue;
    o.apply(draft);
    draft.applied.push(o.id);
  }
}
export {
  AMAZON_DAYOF,
  AMAZON_DAYS,
  AMAZON_ITEMS,
  APPLY_DAYS,
  COURSE1_GOAL_DAYS,
  DATA_EPOCH,
  DAY_START_HOUR,
  DAY_TYPE_LABEL,
  DEFAULT_SETTINGS,
  DESIGN_TOPICS,
  DINNER_SLOT_IDS,
  EPOCH_DAY1,
  EVENING_LINES,
  FAT_LOSS_NOTE,
  FOUNDATION_SUBJECTS,
  ONE_OFFS,
  PLACES,
  PREP_WINDOW_DAYS,
  PROTEIN_DINNERS,
  RING_WINDOW,
  SETTINGS_VERSION,
  SHEET,
  STORY_MINUTES,
  TARGET_DATE,
  TOMORROW,
  activityFor,
  activityLine,
  activityWeek,
  addDays,
  alarmIn,
  alarmTimesOn,
  amazonItem,
  amazonLoggedOn,
  amazonSlotItems,
  amazonSummary,
  applyDayEdit,
  applyOneOffs,
  bellLine,
  boundaryOk,
  buildAmazonDay,
  buildPlan,
  buildPraise,
  buildSchedule,
  coachFor,
  completeFocusItem,
  configureMission,
  course1Goal,
  courseProgress,
  dailyBudget,
  dayEditFor,
  dayExtras,
  dayMisses,
  dayModeFor,
  dayScore,
  daySlots,
  dayTypeFor,
  dayTypeOf,
  daysBetween,
  defaultState,
  designForecast,
  designTopic,
  dinnerFor,
  dressSlots,
  dsaStreak,
  dsaTotals,
  dueAlarm,
  endFocus,
  executionStreak,
  exerciseSlotFor,
  extendFocus,
  extrasFor,
  fitnessStreak,
  fitnessWeek,
  focusElapsed,
  focusQueue,
  formatClock,
  formatClockRange,
  formatHM,
  formatLong,
  formatShort,
  formatWeekday,
  freshForNewEpoch,
  freshKeepingSettings,
  generalSlotItems,
  handled,
  hasActivity,
  isStaleEpoch,
  istClock,
  istMinutes,
  kickoffFor,
  lcUrl,
  lectureActive,
  lectureMinutes,
  lecturePlan,
  logWake,
  makePuzzle,
  minutesUntil,
  missedIds,
  missionTotalDays,
  moveItem,
  nextAlarm,
  nudgesDue,
  openApnaModules,
  outingFor,
  parseState,
  pauseFocus,
  pendingOneOffs,
  pickVoice,
  plannedHits,
  prepCapacity,
  programInfo,
  quoteForDay,
  realityCheck,
  resetDay,
  revisionsDue,
  roleCapacity,
  roleMinutesOn,
  scheduleFor,
  scheduleSettingsFor,
  sessionFor,
  setActivity,
  setBlockStart,
  setBusy,
  setEveningShift,
  setExerciseOverride,
  setMissed,
  setSkipped,
  setSwitchStep,
  sheetCandidates,
  sheetCoreDate,
  sheetMinutesOn,
  sheetPart,
  sheetProgress,
  sheetTopic,
  shiftFrom,
  slotsFor,
  startFocus,
  startProgram,
  storiesBefore,
  studyCapacity,
  switchForecast,
  switchLine,
  switchPhases,
  switchPlan,
  taskById,
  tickExtra,
  timeSplit,
  todayISO,
  todayWork,
  trackRoles,
  upcomingAlarms,
  usualSlotsFor,
  voiceScore,
  wakeLine,
  walkStreak,
  weekdayOf,
  weekdaySleepHours,
  weekendShift,
  withDinner
};
