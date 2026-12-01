// Engine checks against the generated bundle, so the numbers the mail and
// the app both rely on are pinned: day numbers, the Amazon window, study
// capacity, the planner's tiers and revisions. Run: npm run verify

import * as E from '../netlify/functions/_shared/engine.mjs';

let fail = 0;
const check = (label, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) fail += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label.padEnd(58)} ${JSON.stringify(actual)}${ok ? '' : `   (expected ${JSON.stringify(expected)})`}`);
};
const truthy = (label, v) => check(label, Boolean(v), true);

const TODAY = '2026-10-29'; // a Thursday
const startedOn = E.addDays(TODAY, -2);
const fresh = (extra = {}) =>
  E.parseState({
    program: { startedOn, phase: 'amazon', amazonWindowDays: 14, amazonExtendedDays: 0, ...(extra.program ?? {}) },
    amazon: { stage: 'awaiting_invite', oaDate: '2026-10-19', items: {}, extras: {}, solidTopics: [], ...(extra.amazon ?? {}) },
    settings: { settingsVersion: 5, ...(extra.settings ?? {}) },
    ...(extra.rest ?? {}),
  });

console.log('\n=== Program: Day 1 is the date Start was pressed ===');
const info = E.programInfo(fresh(), TODAY);
check('started two days ago is Day 3', info.day, 3);
check('Amazon day matches', info.amazon.day, 3);
check('a 14-day window ends 13 days after Day 1', info.amazon.endsOn, E.addDays(startedOn, 13));
check('12 days left in the window, counting today', info.amazon.daysLeft, 12);
check('not overrun', info.amazon.overrun, false);
check('before Start the day is 0', E.programInfo(E.parseState({}), TODAY).day, 0);

console.log('\n=== His day: the timetable he set on 1 Dec 2026 ===');
const s = E.DEFAULT_SETTINGS;
const wd = E.daySlots(s, 'weekday', 'morning');
const at = (id) => wd.find((x) => x.id === id);
check('the weekday: wake, run, ready, office, home, AI, break, Apna again, dinner, Java DSA, sheet, walk, revise, sleep', wd.map((x) => x.id), ['wake', 'am-run', 'ready', 'office', 'settle', 'block1', 'eve-break', 'eve-ai', 'dinner', 'block2', 'sheet', 'walk', 'block3', 'sleep']);
check('times: wake, run, out of the door, office out, AI, break, Apna again, dinner, DSA, sheet, walk, revise, lights out', [at('wake').start, at('am-run').start, at('am-run').end, at('office').start, at('office').end, at('block1').start, at('eve-break').start, at('eve-ai').start, at('dinner').start, at('block2').start, at('sheet').start, at('walk').start, at('block3').start, at('block3').end], ['07:45', '08:00', '09:00', '10:00', '17:00', '17:30', '19:30', '19:45', '20:30', '21:00', '22:15', '23:00', '23:45', '00:00']);
check('weekday study: AI 120 + 45, Java DSA 75, sheet 45', E.studyCapacity(s, 'weekday', 'morning'), 285);
check('while Apna runs the AI track owns block 1 and the 19:45 session', E.trackRoles('ai', 'weekday').reduce((n, r) => n + E.roleCapacity(s, 'weekday', r, 'morning'), 0), 165);
check('Java DSA owns the 75-minute lecture block', E.roleCapacity(s, 'weekday', 'lecture', 'morning'), 75);
check('the 19:45 session turns to system design once Apna is done', [E.roleCapacity(s, 'weekday', 'design', 'morning'), E.roleCapacity({ ...s, apnaOpen: false }, 'weekday', 'design', 'morning'), E.daySlots({ ...s, apnaOpen: false }, 'weekday', 'morning').find((x) => x.study === 'design')?.start], [0, 45, '19:45']);
check('the weekend freelance switch leaves a weekday alone', E.studyCapacity({ ...s, freelanceEnabled: false }, 'weekday', 'morning'), 285);
check('the revise-and-plan block holds no items', at('block3')?.capacity, 0);
const satSlots = E.daySlots(s, 'saturday', 'morning').filter((x) => x.capacity > 0);
check('Saturday capacity is the sum of its study blocks', E.studyCapacity(s, 'saturday', 'morning'), satSlots.reduce((n, x) => n + x.capacity, 0));
check('Saturday blocks', satSlots.map((x) => [x.id, x.capacity]), [['sat-a', 180], ['sat-design', 120], ['sat-c', 60]]);
check('Sunday blocks: Java DSA then a timed sheet hour', E.daySlots(s, 'sunday', 'morning').filter((x) => x.capacity > 0).map((x) => [x.id, x.capacity]), [['sun-a', 180], ['sun-mock', 60], ['sun-sheet', 60], ['sun-lecture', 60]]);
check('no empty block survives a late weekend wake', E.daySlots(s, 'sunday', 'morning').every((x) => x.kind === 'sleep' || x.start !== x.end), true);
check('every day type has the evening walk', ['weekday', 'saturday', 'sunday'].map((t) => E.daySlots(s, t, 'morning').some((x) => x.kind === 'walk')), [true, true, true]);
check('weekday sleep is 7 h 45, midnight to 07:45', E.weekdaySleepHours(s), 7.8);
check('Sunday night is eight hours before Monday’s run', [E.daySlots(s, 'sunday', 'morning').find((x) => x.id === 'sun-sleep')?.start, E.daySlots(s, 'sunday', 'morning').find((x) => x.id === 'sun-sleep')?.end], ['23:45', '07:45']);
const rest = E.daySlots(s, 'weekday', 'rest');
check('a rest day swaps the morning run for a stretch; the evening stays', [rest.find((x) => x.id === 'am-rest')?.start, rest.some((x) => x.kind === 'move'), rest.some((x) => x.id === 'eve-ai')], ['08:00', false, true]);
const eve = E.daySlots(s, 'weekday', 'evening');
check('a missed morning: an easy start, then the run after block 1 in place of the break and the 19:45 session', eve.map((x) => x.id).slice(1, 9), ['am-easy', 'ready', 'office', 'settle', 'block1', 'pm-run', 'dinner', 'block2']);
check('the evening run is 19:30 to 20:30', [eve.find((x) => x.id === 'pm-run')?.start, eve.find((x) => x.id === 'pm-run')?.end], ['19:30', '20:30']);
check('revise and plan off: sleep starts when the walk ends', E.daySlots({ ...s, studyBlock3Enabled: false }, 'weekday', 'morning').slice(-2).map((x) => [x.id, x.start]), [['walk', '23:00'], ['sleep-early', '23:45']]);
check('after prep the 17:30 block is the AI track', E.daySlots(s, 'weekday', 'morning', 'general').find((x) => x.id === 'block1')?.label, 'AI track — revise, then the next module');

console.log('\n=== The prep planner ===');
const plan = E.buildAmazonDay(fresh(), TODAY);
check('fresh state plans in curriculum mode', plan.mode, 'curriculum');
truthy('the plan is not empty', plan.planned.length > 0);
truthy('total minutes fit the budget', plan.totalMinutes <= plan.budget);
truthy('at least one P0 item', plan.planned.some((p) => p.tier === 'P0'));
truthy('every item has a reason', plan.planned.every((p) => p.reason.length > 0));
check('prep capacity: block 1, the 19:45 session and the sheet set, not the lecture or design', [plan.capacity, E.prepCapacity(fresh(), TODAY)], [210, 210]);
check('the budget is 85% of that', plan.budget, Math.round(210 * 0.85));
check('with the lecture off, prep gets block 2 too', E.buildAmazonDay(fresh({ settings: { parallelLecture: false } }), TODAY).capacity, 285);
check('no DSA sheet while prep is the programme: its own set holds those problems', E.todayWork(fresh(), TODAY).extras.filter((e) => e.kind === 'sheet').length, 0);

const tight = E.buildAmazonDay(fresh({ program: { amazonWindowDays: 7 } }), TODAY);
truthy('a 7-day window keeps the floor at P0 or P1', tight.tierFloor === 'P0' || tight.tierFloor === 'P1');
truthy('the pace note talks in hours', /\d+h/.test(tight.pace.note));

const soon = E.buildAmazonDay(fresh({ amazon: { stage: 'interview_scheduled', interviewDate: E.addDays(TODAY, 4) } }), TODAY);
check('four days out is interview mode', [soon.mode, soon.daysToInterview], ['interview', 4]);
check('the first planned item is from Phase 3', soon.planned.find((p) => !p.revision)?.item.phase, 3);

console.log('\n=== The parallel lecture: one Apna College module a night ===');
{
  const work = E.todayWork(fresh(), TODAY);
  check('tonight holds the first Apna module, capped at its block', work.lecture.map((m) => [m.milestone.id, m.minutes]), [['ap-03', 30]]);
  check('the lecture is planned and scored with the prep set', work.plannedIds.includes('ap-03'), true);
  const sched = E.buildSchedule(E.DEFAULT_SETTINGS, work.items, 'weekday', 'morning');
  check('the lecture sits in the lecture block, prep in block 1', [sched.slots.find((x) => x.id === 'block2')?.items.map((i) => i.id), sched.slots.find((x) => x.id === 'block1')?.items.every((i) => i.kind !== 'lecture')], [['ap-03'], true]);
  const ticked = fresh({ rest: { foundation: { 'ap-03': true } } });
  check('a ticked module moves the lecture to the next one', E.todayWork(ticked, TODAY).lecture.map((m) => [m.milestone.id, m.minutes]), [['ap-04', 75]]);
  check('ten days from an interview the lecture pauses', E.lectureActive(fresh({ amazon: { stage: 'interview_scheduled', interviewDate: E.addDays(TODAY, 8) } }), TODAY), false);
  check('the setting turns it off', E.todayWork(fresh({ settings: { parallelLecture: false } }), TODAY).lecture.length, 0);
  check('after prep the roadmap plans Apna itself', E.lectureActive(fresh({ program: { phase: 'general', generalStartedOn: TODAY } }), TODAY), false);
}

console.log('\n=== Today’s numbers, dinners, rest days ===');
{
  const st = E.parseState({ activity: { [TODAY]: { steps: 9240.6, walkKm: 5.234, activeKcal: -5, totalKcal: 99999, runKm: 'x' }, bad: { steps: 1 } } });
  check('activity keeps sane numbers only, rounded', st.activity, { [TODAY]: { walkKm: 5.23, steps: 9241 } });
  const draft = structuredClone(st);
  E.setActivity(draft, TODAY, 'runKm', 3.1);
  E.setActivity(draft, TODAY, 'steps', undefined);
  check('setActivity sets and clears one number', draft.activity[TODAY], { walkKm: 5.23, runKm: 3.1 });
  check('the activity line lists only what was entered', E.activityLine(draft.activity[TODAY]), 'run 3.1 km · walk 5.2 km');
  const week = E.activityWeek(draft, 5, TODAY);
  check('the week counts walks that reached the target', [week.loggedDays, week.walkTargetDays, week.totals.walkKm], [1, 1, 5.2]);
  check('Monday is egg bhurji, Sunday is rajma or chole', [E.dinnerFor('2026-11-23').id, E.dinnerFor('2026-11-29').id], ['egg-bhurji', 'rajma-curd']);
  check('every dinner is vegetarian or eggs', E.PROTEIN_DINNERS.every((d) => !/chicken|fish|mutton|meat|prawn/i.test(d.name + d.plate)), true);
  const ov = E.parseState({ exerciseOverrides: { '2026-11-24': 'evening', '2026-11-25': 'rest', '2026-11-28': 'evening' } });
  check('runs are in the morning; a weekday can move to the evening; rest stays; a weekend stays morning', [E.exerciseSlotFor(ov, '2026-11-23'), E.exerciseSlotFor(ov, '2026-11-24'), E.exerciseSlotFor(ov, '2026-11-25'), E.exerciseSlotFor(ov, '2026-11-28')], ['morning', 'evening', 'rest', 'morning']);
  const moved = JSON.parse(JSON.stringify(ov));
  E.setExerciseOverride(moved, '2026-11-26', 'evening');
  E.setExerciseOverride(moved, '2026-11-24', 'morning');
  check('evening and rest are stored; morning clears the day', [moved.exerciseOverrides['2026-11-26'], moved.exerciseOverrides['2026-11-24'] ?? null], ['evening', null]);
}

console.log('\n=== Settings v5: an older timetable takes his new day, preferences stay ===');
{
  const old = E.parseState({ settings: { settingsVersion: 4, wakeTime: '09:00', studyBlock3End: '02:00', eveningEmailTime: '17:00', emailEnabled: false, dsaTargetPerDay: 4, theme: 'dark', walkTargetKm: 6, twoYearMark: '2027-01-18' } });
  check('timetable and mail times reset to the new defaults', [old.settings.wakeTime, old.settings.studyBlock3End, old.settings.officeEnd, old.settings.morningEmailTime, old.settings.eveningEmailTime], ['07:45', '00:00', '17:00', '07:30', '17:15']);
  check('preferences survive, with the walk target and the switch dates', [old.settings.emailEnabled, old.settings.dsaTargetPerDay, old.settings.theme, old.settings.walkTargetKm, old.settings.twoYearMark], [false, 4, 'dark', 6, '2027-01-18']);
  check('a v5 blob keeps its own times', E.parseState({ settings: { settingsVersion: 5, wakeTime: '08:30', walkTargetKm: 6 } }).settings.wakeTime, '08:30');
  check('the target is the end of February 2027', E.TARGET_DATE, '2027-02-28');
}

console.log('\n=== Spaced revision ===');
// nextRevisit: a hint comes back in 3 days (logAmazonItem writes revisitOn = doneOn + 3).
const hinted = fresh({ amazon: { items: { 'two-sum': { doneOn: TODAY, outcome: 'hint', revisitOn: E.addDays(TODAY, 3), revisits: 0 } } } });
check('not due two days later', E.revisionsDue(hinted, E.addDays(TODAY, 2)).map((i) => i.key), []);
check('due three days later', E.revisionsDue(hinted, E.addDays(TODAY, 3)).map((i) => i.key), ['two-sum']);
const revPlan = E.buildAmazonDay(hinted, E.addDays(TODAY, 3));
check('the revision leads the plan as a P0 re-solve', [revPlan.planned[0]?.id, revPlan.planned[0]?.tier, revPlan.planned[0]?.revision], ['rev:two-sum', 'P0', true]);
check('a logged item leaves the curriculum pool', E.buildAmazonDay(hinted, TODAY).planned.some((p) => p.id === 'two-sum'), false);

console.log('\n=== Dates ===');
check('todayISO rolls at 04:00 IST', E.todayISO(new Date('2026-10-29T22:29:00Z')), '2026-10-29');
check('istClock 22:30Z is 04:00', E.istClock(new Date('2026-10-29T22:30:00Z')), '04:00');
check('todayISO after the roll-over', E.todayISO(new Date('2026-10-29T22:30:00Z')), '2026-10-30');
check('daysBetween across a month', E.daysBetween('2026-10-29', '2026-11-02'), 4);

console.log('\n=== The restart epochs: Day 1 is the day the new epoch is first read ===');
{
  const RESTART = '2026-11-29'; // a Sunday
  const at = (hhmm) => new Date(`${RESTART}T${hhmm}:00+05:30`);
  const old = E.parseState({
    dataEpoch: 6,
    updatedAt: '2026-11-26T18:00:00.000Z',
    program: { startedOn: '2026-11-23', phase: 'amazon', amazonWindowDays: 28, amazonExtendedDays: 7 },
    amazon: { stage: 'awaiting_invite', oaDate: '2026-10-19', items: { 'two-sum': { doneOn: '2026-11-24', outcome: 'independent', revisits: 0 } }, extras: {}, solidTopics: [] },
    foundation: { 'ap-03': true, 'ap-04': true, 'ap-05': true },
    days: { '2026-11-25': { planned: ['ap-03'], completed: ['ap-03'] } },
    dsa: [{ id: 'a', date: '2026-11-25', problem: 'X', pattern: 'arrays', difficulty: 'easy', outcome: 'solved', minutes: 10, revision: false }],
    runs: [{ id: 'r', date: '2026-11-25', slot: 'morning', kind: 'run', minutes: 30 }],
    activity: { '2026-11-25': { steps: 8000 } },
    work: [{ id: 'w', date: '2026-10-20', raw: 'did a thing', metricNeeded: true, tags: [] }],
    health: { labs: [{ id: 'l', date: '2026-09-10', marker: 'HDL', value: '50' }], weight: { '2026-10-01': 80 } },
    settings: { settingsVersion: 3, emailEnabled: false, dsaTargetPerDay: 4, wakeTime: '08:00', exerciseStart: '08:05', exerciseEnd: '08:30', walkTargetKm: 6 },
  });
  truthy('an epoch-6 blob is stale', E.isStaleEpoch(old));
  const r = E.freshForNewEpoch(old, RESTART, at('15:20'));
  check('fresh state is on the current epoch, 8', [r.dataEpoch, E.DATA_EPOCH], [8, 8]);
  check('course ticks are kept: they are finished lectures', Object.keys(r.foundation), ['ap-03', 'ap-04', 'ap-05']);
  check('day logs and DSA attempts are forgotten', [Object.keys(r.days).length, r.dsa.length], [0, 0]);
  const sameDay = E.freshForNewEpoch({ ...old, days: { ...old.days, [RESTART]: { planned: ['ap-06'], completed: ['ap-06'] } } }, RESTART, at('06:30'));
  check('the restart day keeps its own log: a morning tick still counts', sameDay.days[RESTART], { planned: ['ap-06'], completed: ['ap-06'] });
  check('real-life records survive: runs and daily numbers', [r.runs.length, Object.keys(r.activity).length], [1, 1]);
  check('the prep tracker survives', Object.keys(r.amazon.items), ['two-sum']);
  check('Day 1 is today; the roadmap starts today; prep is paused', [r.program.startedOn, r.program.generalStartedOn, r.program.phase, r.program.amazonPausedOn], [RESTART, RESTART, 'general', RESTART]);
  check('work, labs, weight and preferences survive', [r.work.length, r.health.labs.length, Object.keys(r.health.weight).length, r.settings.emailEnabled, r.settings.dsaTargetPerDay, r.settings.walkTargetKm], [1, 1, 1, false, 4, 6]);
  check('the timetable is his new day: wake 07:45, the run 08:00 to 09:00', [r.settings.wakeTime, r.settings.exerciseStart, r.settings.exerciseEnd], ['07:45', '08:00', '09:00']);
  check('restarted at 15:20: the afternoon is a kickoff from 15:15', r.program.kickoff, { date: RESTART, from: '15:15' });
  check('restarted at 09:00: no kickoff', E.freshForNewEpoch(old, RESTART, at('09:00')).program.kickoff ?? null, null);
  check('restarted at 20:00: too close to dinner for a kickoff', E.freshForNewEpoch(old, RESTART, at('20:00')).program.kickoff ?? null, null);
  const TUE = '2026-12-01';
  const atTue = (hhmm) => new Date(`${TUE}T${hhmm}:00+05:30`);
  check('a weekday restart at 16:45, still at the office: no kickoff', E.freshForNewEpoch(old, TUE, atTue('16:45')).program.kickoff ?? null, null);
  check('a weekday restart at 18:10, after block 1 began: still no kickoff', E.freshForNewEpoch(old, TUE, atTue('18:10')).program.kickoff ?? null, null);
  const base = E.freshForNewEpoch(old, TUE, atTue('09:00'));
  const storedAt = (from) => ({ ...base, program: { ...base.program, kickoff: { date: TUE, from } } });
  const block1 = (st) => [E.dayTypeFor(st, TUE), E.slotsFor(st, TUE).find((x) => x.id === 'block1')?.start];
  check('stored weekday kickoffs from 16:45 and 18:15 are ignored: block 1 at 17:30', [block1(storedAt('16:45')), block1(storedAt('18:15'))], [['weekday', '17:30'], ['weekday', '17:30']]);
  const WED = '2026-12-02';
  const lateCopy = E.freshForNewEpoch(
    E.parseState({ ...old, days: { ...old.days, [TUE]: { planned: ['ap-06'], completed: ['ap-06'] }, [WED]: { planned: ['ap-07'], completed: [] } } }),
    WED,
    new Date(`${WED}T18:30:00+05:30`),
  );
  check('a copy first opened on Wed 2 Dec keeps Day 1 on 1 Dec, and no kickoff', [lateCopy.program.startedOn, lateCopy.program.generalStartedOn, lateCopy.program.kickoff ?? null], [TUE, TUE, null]);
  check('and keeps its logs from Day 1 on, not the older ones', Object.keys(lateCopy.days).sort(), [TUE, WED]);
  check('so 2 Dec is Day 2 there too', E.programInfo(lateCopy, WED).day, 2);
  check('a never-written blob stays not started', Boolean(E.freshForNewEpoch(E.parseState({}), RESTART, at('15:20')).program.startedOn), false);
  check('an epoch-5 blob does not bring its old ticks back', Object.keys(E.freshForNewEpoch(E.parseState({ dataEpoch: 5, updatedAt: '2026-11-01T00:00:00.000Z', foundation: { 'ap-03': true } }), RESTART, at('15:20')).foundation).length, 0);
  check('programInfo is Day 1 today, prep paused', [E.programInfo(r, RESTART).day, E.programInfo(r, RESTART).amazonPaused], [1, true]);
  const reset = E.freshKeepingSettings({ ...r, settings: { ...r.settings, wakeTime: '07:30' } });
  check('the manual reset starts over: not started, tracker empty, timetable kept', [Boolean(reset.program.startedOn), Object.keys(reset.amazon.items).length, reset.settings.wakeTime, reset.runs.length], [false, 0, '07:30', 1]);

  console.log('\n=== The two-track day: revise, AI first, Java DSA alongside ===');
  E.configureMission(r.program.generalStartedOn);
  const day1 = E.todayWork(r, RESTART);
  check('the restart day is the kickoff timetable', E.dayTypeFor(r, RESTART), 'kickoff');
  check('Day 1 revises the last two modules before the restart', day1.general.recall?.modules, ['Python Fundamentals Part 1 (4)', 'Python Fundamentals Part 2 (5)']);
  check('order: revision, three AI modules, then Java DSA', day1.items.map((i) => i.kind), ['recall', 'ai', 'ai', 'ai', 'alpha', 'alpha']);
  check('the AI track starts where the ticks stop', day1.items[1].id, 'ap-06');
  check('the DSA track starts at Alpha part 1', day1.items.find((i) => i.kind === 'alpha')?.id, 'al-01');
  check('no separate problem count while Alpha runs', day1.general.dsa.active, false);
  const k = E.buildSchedule(E.scheduleSettingsFor(r, RESTART), day1.items, 'kickoff', 'morning', 'general');
  const block = (id) => k.slots.find((x) => x.id === id);
  check('kickoff blocks from 15:15; Java DSA in the 21:00 block', [block('k-a').start, block('k-b').start, block('k-night').start], ['15:15', '17:45', '21:00']);
  check('revision and AI fill the afternoon; Java DSA the night', [block('k-a').items.map((i) => i.kind), block('k-night').items.map((i) => i.kind)], [['recall', 'ai'], ['alpha', 'alpha']]);
  check('nothing overflows on Day 1', k.overflow.length, 0);
  check('the restart night: lights out at midnight, up at 07:45 for the run', [k.slots.at(-1).start, k.slots.at(-1).end], ['00:00', '07:45']);

  const mon = E.todayWork(r, '2026-11-30');
  check('a weekday while Apna runs: revise, AI, Java DSA, the sheet', [...new Set(mon.items.map((i) => i.kind))], ['recall', 'ai', 'alpha', 'sheet']);
  const monSched = E.buildSchedule(E.scheduleSettingsFor(r, '2026-11-30'), mon.items, 'weekday', 'morning', 'general');
  const monBlock = (id) => monSched.slots.find((x) => x.id === id).items.map((i) => i.kind);
  check('block 1 revises, then a module', monBlock('block1'), ['recall', 'ai']);
  check('Apna again at 19:45; Java DSA at 21:00, the sheet after it', [monBlock('eve-ai'), monBlock('block2'), monBlock('sheet')], [['ai'], ['alpha', 'alpha'], ['sheet', 'sheet']]);
  check('what does not fit continues tomorrow instead of crossing tracks', monSched.overflow.map((i) => i.kind).sort(), ['ai', 'alpha']);
  check('Sunday keeps Java DSA in the timed block', E.todayWork(r, '2026-12-06').items.filter((i) => i.kind === 'alpha').length > 0, true);

  // Ticking keeps the item in today's plan instead of pulling the next one in.
  const ticked = structuredClone(r);
  ticked.foundation['ap-06'] = true;
  ticked.days[RESTART] = { planned: day1.plannedIds, completed: ['ap-06', 'recall'] };
  check('a module ticked today stays in today’s list', E.todayWork(ticked, RESTART).items.map((i) => i.id), day1.items.map((i) => i.id));
  check('revision and one module done is 2 of 6 planned', E.dayScore(ticked, RESTART), 33);
  const next = E.todayWork(ticked, '2026-11-30');
  check('tomorrow revises what was ticked today', next.general.recall?.modules, ['Python Fundamentals Part 3 (6)']);
  check('tomorrow carries the unticked AI module first', next.items.find((i) => i.kind === 'ai')?.id, 'ap-07');

  console.log('\n=== The 30-day goal for Apna AI/ML ===');
  const goal = E.course1Goal(r, 1);
  check('the goal is Day 30, 28 Dec', [goal.goalDay, goal.goalDate], [30, '2026-12-28']);
  // Since 1 Dec the weekday AI track is block 1 and the 19:45 session (2 h 45): the midnight hour became sleep.
  truthy('Apna in both evening sessions lands Course 1 within a week of the goal', goal.etaDay !== null && goal.etaDay <= 37);
  const courses = E.courseProgress(r, 1);
  check('both tracks start active', courses.filter((c) => c.status === 'active').map((c) => c.tier), [1, 0]);
  truthy('5ME is forecast after Apna', courses.find((c) => c.tier === 2).etaDay > goal.etaDay);

  console.log('\n=== The day editor: move a block, skip a block, move a task ===');
  const MON = '2026-11-30';
  const slotOf = (xs, id) => xs.find((x) => x.id === id);
  const moved = structuredClone(r);
  moved.dayEdits = { [MON]: { starts: { block1: '18:00' } } };
  const ms = E.slotsFor(moved, MON);
  check('block 1 starts at 18:00 and his own time ends there', [slotOf(ms, 'block1').start, slotOf(ms, 'settle').end, slotOf(ms, 'block1').capacity], ['18:00', '18:00', 90]);
  check('marked as edited; the usual day and Settings are untouched', [slotOf(ms, 'block1').edited, slotOf(E.usualSlotsFor(moved, MON), 'block1').start, moved.settings.studyBlock1Start], [true, '17:30', '17:30']);
  const bad = structuredClone(r);
  bad.dayEdits = { [MON]: { starts: { block1: '20:00' } } };
  check('a start past the block’s own end is ignored', slotOf(E.slotsFor(bad, MON), 'block1').start, '17:30');
  const skip = structuredClone(r);
  skip.dayEdits = { [MON]: { skipped: ['block2'] } };
  const skipSched = E.scheduleFor(skip, MON, E.todayWork(skip, MON).items);
  check('a skipped lecture block keeps its time and holds nothing', [slotOf(skipSched.slots, 'block2').skipped, slotOf(skipSched.slots, 'block2').start, slotOf(skipSched.slots, 'block2').items.length], [true, '21:00', 0]);
  const firstAi = mon.items.find((i) => i.kind === 'ai');
  const pin = structuredClone(r);
  pin.dayEdits = { [MON]: { moves: { [firstAi.id]: 'block2' } } };
  const pinSched = E.scheduleFor(pin, MON, E.todayWork(pin, MON).items);
  check('a task moved to the lecture block goes there first, marked as moved', [slotOf(pinSched.slots, 'block2').items[0]?.id, slotOf(pinSched.slots, 'block2').items[0]?.pinned], [firstAi.id, true]);
  const tom = structuredClone(r);
  tom.days[MON] = { planned: mon.plannedIds, completed: [] };
  E.moveItem(tom, MON, firstAi.id, E.TOMORROW);
  const monAfter = E.todayWork(tom, MON);
  check('sent to tomorrow: off the day, its plan and its score; listed as deferred', [monAfter.items.some((i) => i.id === firstAi.id), monAfter.plannedIds.includes(firstAi.id), tom.days[MON].planned.includes(firstAi.id), monAfter.deferred.map((x) => x.id)], [false, false, false, [firstAi.id]]);
  const tue = E.todayWork(tom, '2026-12-01');
  check('next day it leads the AI track and reads as carried over', [tue.items.find((i) => i.kind === 'ai')?.id, tue.items.find((i) => i.id === firstAi.id)?.carried], [firstAi.id, true]);
  E.moveItem(tom, MON, firstAi.id, null);
  check('bringing it back restores the day and its score', [E.todayWork(tom, MON).items.some((i) => i.id === firstAi.id), tom.days[MON].planned.includes(firstAi.id), tom.dayEdits[MON] ?? null], [true, true, null]);
  const res = structuredClone(r);
  E.setBlockStart(res, MON, 'walk', '22:30');
  E.setSkipped(res, MON, 'freelance', true);
  check('edits are stored per day', res.dayEdits[MON], { starts: { walk: '22:30' }, skipped: ['freelance'] });
  E.resetDay(res, MON);
  check('reset puts the usual day back', res.dayEdits[MON] ?? null, null);
  check('a hostile edit blob parses to nothing', E.parseState({ dayEdits: { nope: 1, [MON]: { starts: { block1: 'x' }, skipped: [5], moves: { '<b>': 'block1' } } } }).dayEdits, {});

  console.log('\n=== Focus mode: one task at a time, a timer that survives a reload ===');
  const fq = E.focusQueue(r, MON);
  check('the queue runs in timetable order: revise, AI, Apna again, Java DSA, the sheet', fq.map((i) => i.kind), ['recall', 'ai', 'ai', 'alpha', 'alpha', 'sheet', 'sheet']);
  check('every task has a reason and nothing is done yet', [fq.every((i) => i.reason.length > 0), fq.some((i) => i.done)], [true, false]);
  const f = structuredClone(r);
  const t0 = Date.parse('2026-11-30T12:00:00Z');
  E.startFocus(f, { date: MON, itemId: fq[1].id, label: fq[1].title, totalSeconds: 3600 }, new Date(t0).toISOString());
  check('ten minutes in, ten minutes elapsed', E.focusElapsed(f, t0 + 600_000), 600);
  E.pauseFocus(f, t0 + 600_000);
  check('paused time does not count', E.focusElapsed(f, t0 + 900_000), 600);
  E.startFocus(f, { date: MON, itemId: fq[1].id, label: fq[1].title, totalSeconds: 3600 }, new Date(t0 + 900_000).toISOString());
  E.extendFocus(f, 300);
  check('resuming the same task keeps the banked time; +5 adds to the plan', [E.focusElapsed(f, t0 + 1_200_000), f.focus.totalSeconds], [900, 3900]);
  const mins = E.endFocus(f, t0 + 1_200_000, 'completed');
  E.completeFocusItem(f, fq[1], MON, mon.plannedIds, { minutes: mins });
  check('finishing records deep work and ticks the module on the course and the day', [mins, f.deepWork.at(-1)?.actualMinutes, f.foundation[fq[1].id], f.days[MON].completed.includes(fq[1].id), f.focus ?? null], [15, 15, true, true, null]);
  check('the queue now shows it done', E.focusQueue(f, MON).find((i) => i.id === fq[1].id)?.done, true);
  check('a corrupt focus blob is dropped', E.parseState({ focus: { date: 'x', totalSeconds: -5 } }).focus ?? null, null);
}

console.log(`\n${fail === 0 ? 'ALL ENGINE CHECKS PASSED' : `${fail} ENGINE CHECK(S) FAILED`}\n`);
process.exit(fail === 0 ? 0 : 1);
