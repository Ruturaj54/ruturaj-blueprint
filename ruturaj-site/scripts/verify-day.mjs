// Checks for the day he set on 2 Dec 2026, against the generated bundle:
// Day 1 on Thu 3 Dec (epoch 9), the 12-hour clock, the freelance-call shift
// and the alarm. Run: npm run verify

import * as E from '../netlify/functions/_shared/engine.mjs';

let fail = 0;
const check = (label, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) fail += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label.padEnd(58)} ${JSON.stringify(actual)}${ok ? '' : `   (expected ${JSON.stringify(expected)})`}`);
};
const truthy = (label, v) => check(label, Boolean(v), true);
const at = (iso, hhmm) => new Date(`${iso}T${hhmm}:00+05:30`);

const TUE = '2026-12-01';
const WED = '2026-12-02';
// Epoch 9's Day 1. These checks replay that restart (day1 passed explicitly); epoch 10's are below.
const THU = '2026-12-03';
const FRI = '2026-12-04';

// His blob before this version: epoch 8, Day 1 on 1 Dec, the 18:15 restart stored, three Apna modules done.
const blob = (days = {}) =>
  E.parseState({
    dataEpoch: 8,
    updatedAt: '2026-12-01T13:00:00.000Z',
    program: { startedOn: TUE, phase: 'general', generalStartedOn: TUE, amazonPausedOn: TUE, amazonWindowDays: 28, amazonExtendedDays: 0, kickoff: { date: TUE, from: '18:15' } },
    foundation: { 'ap-03': true, 'ap-04': true, 'ap-05': true },
    settings: { settingsVersion: 5 },
    days: { [TUE]: { planned: ['ap-06'], completed: [] }, ...days },
  });

console.log('\n=== Day 1 is Thursday 3 December (epoch 9) ===');
truthy('an epoch-8 blob is stale', E.isStaleEpoch(blob()));
const eve = E.freshForNewEpoch(blob(), WED, at(WED, '22:30'), THU);
check('epoch 10 restarts on Sat 5 Dec; these replay epoch 9 on 3 Dec', [E.EPOCH_DAY1, E.DATA_EPOCH], ['2026-12-05', 10]);
check('opened on Wed 2 Dec: Day 1 tomorrow, no kickoff, no old logs', [eve.program.startedOn, eve.program.generalStartedOn, eve.program.kickoff ?? null, Object.keys(eve.days)], [THU, THU, null, []]);
check('course ticks stay', Object.keys(eve.foundation), ['ap-03', 'ap-04', 'ap-05']);
const evening = E.programInfo(eve, WED);
check('that evening previews Day 1: started, upcoming, Day 1', [evening.started, evening.upcoming, evening.day], [true, true, 1]);
check('the preview is the roadmap, not surprise prep', E.todayWork(eve, WED).phase, 'general');
check('nothing nudges the evening before', E.nudgesDue(eve, at(WED, '23:45')).length, 0);
check('on Day 1 it is live', [E.programInfo(eve, THU).upcoming, E.programInfo(eve, THU).day], [false, 1]);
const late = E.freshForNewEpoch(blob({ [THU]: { planned: ['ap-06'], completed: ['ap-06'] }, [FRI]: { planned: ['ap-07'], completed: [] } }), FRI, at(FRI, '18:30'), THU);
check('a copy first opened on Fri 4 Dec keeps Day 1 and the logs from it', [late.program.startedOn, Object.keys(late.days).sort(), late.program.kickoff ?? null], [THU, [THU, FRI], null]);
check('so 4 Dec is Day 2 there', E.programInfo(late, FRI).day, 2);

console.log('\n=== The 12-hour clock ===');
check('times', ['07:30', '12:00', '00:00', '17:30', '23:45', '09:05'].map(E.formatClock), ['7:30 AM', '12:00 PM', '12:00 AM', '5:30 PM', '11:45 PM', '9:05 AM']);
check('ranges', [E.formatClockRange('17:30', '19:30'), E.formatClockRange('23:45', '00:00'), E.formatClockRange('11:30', '12:15')], ['5:30–7:30 PM', '11:45 PM – 12:00 AM', '11:30 AM – 12:15 PM']);
check('anything else passes through', E.formatClock('now'), 'now');

console.log('\n=== A freelance call: the evening 45 minutes later ===');
const startOf = (slots, id) => slots.find((x) => x.id === id)?.start;
const usual = E.slotsFor(eve, THU);
const shifted = structuredClone(eve);
E.setEveningShift(shifted, THU, 45);
const moved = E.slotsFor(shifted, THU);
const ids = ['block1', 'eve-break', 'eve-ai', 'dinner', 'block2', 'sheet', 'walk', 'block3', 'sleep'];
check('block 1 and everything after it start 45 minutes later', ids.map((id) => startOf(moved, id)), ['18:15', '20:15', '20:30', '21:15', '21:45', '23:00', '23:45', '00:30', '00:45']);
check('the trip home stretches; the morning stays', [moved.find((x) => x.id === 'settle')?.end, moved.find((x) => x.id === 'sleep')?.end, startOf(moved, 'am-run')], ['18:15', '07:45', '08:00']);
check('every study block keeps its length, so no task is lost', moved.filter((x) => x.kind === 'study').map((x) => x.capacity), usual.filter((x) => x.kind === 'study').map((x) => x.capacity));
check('the block 1 notification follows it to 6:15 PM', E.nudgesDue(shifted, at(THU, '18:15')).find((n) => n.id === 'start:block1')?.title.slice(0, 7), '6:15 PM');
check('the shift is stored on the day only', [shifted.dayEdits[THU], shifted.settings.studyBlock1Start], [{ shift: 45 }, '17:30']);
E.setEveningShift(shifted, THU, null);
check('off again: the usual day', [startOf(E.slotsFor(shifted, THU), 'block1'), shifted.dayEdits[THU] ?? null], ['17:30', null]);
check('a hostile shift parses to nothing', E.parseState({ dayEdits: { [THU]: { shift: 999 } } }).dayEdits, {});

console.log('\n=== The alarm: any time, rings until the sums are solved ===');
const S = E.parseState({ settings: { settingsVersion: 5 } }).settings;
check('defaults: 7:30, 7:35, 7:40, 7:45; three sums; voice automatic; bell on', [S.alarmTimes, S.alarmPuzzles, S.alarmVoice, S.alarmVoiceName, S.studyBell], [['07:30', '07:35', '07:40', '07:45'], 3, true, '', true]);
const junk = E.parseState({ settings: { settingsVersion: 5, alarmTimes: ['22:15', 'x', '25:00', '06:50', '06:50', '15:00', '07:10', '07:20', '07:30', '05:00', '09:00'], alarmPuzzles: 9 } }).settings;
check('any time of day; junk dropped, sorted, at most eight; sums capped', [junk.alarmTimes, junk.alarmPuzzles], [['05:00', '06:50', '07:10', '07:20', '07:30', '09:00', '15:00', '22:15'], 5]);
check('a timetable migration keeps his alarm and his voice', [E.parseState({ settings: { settingsVersion: 4, alarmTimes: ['06:45'], alarmVoiceName: 'Samantha' } }).settings.alarmTimes, E.parseState({ settings: { settingsVersion: 4, alarmVoiceName: 'Samantha' } }).settings.alarmVoiceName], [['06:45'], 'Samantha']);
const day = (time) => ({ date: THU, time });
check('before 7:30 nothing rings', E.dueAlarm(S, {}, at(THU, '07:29')), null);
check('7:30 rings; at 7:41 the latest reached is 7:40', [E.dueAlarm(S, {}, at(THU, '07:30')), E.dueAlarm(S, {}, at(THU, '07:41'))], [day('07:30'), day('07:40')]);
check('unsolved, each rings for an hour: 7:45 until 8:45, then quiet', [E.dueAlarm(S, {}, at(THU, '08:45')), E.dueAlarm(S, {}, at(THU, '08:46'))], [day('07:45'), null]);
const up = { [THU]: [{ at: '07:33', alarm: '07:30', puzzles: 3 }] };
check('solved at 7:33: 7:35, 7:40 and 7:45 stay quiet', ['07:36', '07:41', '07:46'].map((t) => E.dueAlarm(S, up, at(THU, t))), [null, null, null]);
const nap = { alarmTimes: ['07:30', '15:00', '23:50'] };
check('an afternoon alarm still rings after the morning was solved', E.dueAlarm(nap, up, at(THU, '15:02')), day('15:00'));
check('a 11:50 PM alarm still rings at 12:10 AM, on its own date', E.dueAlarm(nap, {}, at(FRI, '00:10')), day('23:50'));
check('next alarm at 11 PM Wed is 7:30 Thu; solved at 7:33, next is tomorrow', [E.nextAlarm(S, {}, at(WED, '23:00')), E.nextAlarm(S, up, at(THU, '07:34'))], [day('07:30'), { date: FRI, time: '07:30' }]);
check('11 PM to 7:30 is 8 h 30; 1 AM to 7:30 is 6 h 30', [E.minutesUntil(day('07:30'), at(WED, '23:00')), E.minutesUntil(day('07:30'), at(THU, '01:00'))], [510, 390]);
const quick = E.alarmIn(20, at(THU, '14:00'));
check('a quick alarm in 20 minutes rings once at 2:20 PM, and only then', [quick, E.dueAlarm({ alarmTimes: [] }, {}, at(THU, '14:19'), [quick]), E.dueAlarm({ alarmTimes: [] }, {}, at(THU, '14:21'), [quick])], [day('14:20'), null, day('14:20')]);
check('the phone schedules every ring in the next day and a half', E.upcomingAlarms(S, {}, at(WED, '22:00')).map((a) => `${a.date} ${a.time}`), ['2026-12-03 07:30', '2026-12-03 07:35', '2026-12-03 07:40', '2026-12-03 07:45']);
check('an older single wake entry reads as a list of one', E.parseState({ wake: { [THU]: { at: '07:31', alarm: '07:30', puzzles: 3 } } }).wake[THU], [{ at: '07:31', alarm: '07:30', puzzles: 3 }]);
const logged = structuredClone(eve);
E.logWake(logged, day('07:30'), '07:32', 3);
E.logWake(logged, day('15:00'), '15:04', 3);
check('each alarm he gets up to is logged, and survives a round trip', E.parseState(JSON.parse(JSON.stringify(logged))).wake[THU], [{ at: '07:32', alarm: '07:30', puzzles: 3 }, { at: '15:04', alarm: '15:00', puzzles: 3 }]);
check('a hostile wake log parses to nothing', E.parseState({ wake: { [THU]: { at: 'soon' }, nope: [{ at: '07:00' }] } }).wake, {});
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const sums = Array.from({ length: 300 }, () => E.makePuzzle(rand));
const value = (p) => {
  const [a, op, b] = p.text.split(' ');
  return op === '+' ? Number(a) + Number(b) : op === '−' ? Number(a) - Number(b) : Number(a) * Number(b);
};
truthy('every sum is right, positive and under 200; all three kinds come up', sums.every((p) => value(p) === p.answer && p.answer > 0 && p.answer < 200) && new Set(sums.map((p) => p.text.split(' ')[1])).size === 3);
const line = E.wakeLine(eve, THU, '07:32');
truthy('the morning line: the time, Day 1, the run and block 1', /^Good morning, Ruturaj\. You're up at 7:32 AM\. Day 1\. Run at 8:00 AM, then block one at 5:30 PM/.test(line));
truthy('an afternoon line greets the afternoon and names what is next', /^Good afternoon, Ruturaj\. You're up at 3:04 PM\. Next: .+ at 5:00 PM\./.test(E.wakeLine(eve, THU, '15:04')));
const kick = E.nudgesDue(eve, at(THU, '17:30')).find((n) => n.id === 'start:block1');
check('the 5:30 PM notification: 12-hour title, a line that gets him going', [kick?.title.slice(0, 9), /the hour is yours: phone in the other room, start now\.$/.test(kick?.body ?? '')], ['5:30 PM ·', true]);
truthy('the 5:30 PM bell line names block 1', /^It's 5:30 PM\. Block one: .+\. Phone in the other room\. Let's go\.$/.test(E.bellLine(eve, THU) ?? ''));

console.log('\n=== The voice: a woman\'s voice, his pick when he has one ===');
const iphone = [{ name: 'Rishi', lang: 'en-IN' }, { name: 'Daniel', lang: 'en-GB' }, { name: 'Samantha', lang: 'en-US' }, { name: 'Bad News', lang: 'en-US' }, { name: 'Amélie', lang: 'fr-CA' }];
check('the iPhone default set: Samantha, never Rishi or a novelty voice', E.pickVoice(iphone)?.name, 'Samantha');
check('a downloaded Indian English voice wins', E.pickVoice([...iphone, { name: 'Isha (Enhanced)', lang: 'en-IN' }])?.name, 'Isha (Enhanced)');
check('his own pick wins when this phone has it, else automatic', [E.pickVoice(iphone, 'Daniel')?.name, E.pickVoice(iphone, 'Not here')?.name], ['Daniel', 'Samantha']);
check('a laptop: the natural Indian voice over Zira', E.pickVoice([{ name: 'Microsoft Zira - English (United States)', lang: 'en-US' }, { name: 'Microsoft Neerja Online (Natural) - English (India)', lang: 'en-IN' }, { name: 'Microsoft David - English (United States)', lang: 'en-US' }])?.name, 'Microsoft Neerja Online (Natural) - English (India)');

console.log('\n=== A blocked-out evening: the company dinner on Day 1 ===');
const dinner = structuredClone(eve);
E.setBusy(dinner, THU, { start: '19:00', end: '21:00', label: 'Company dinner' });
const ds = E.slotsFor(dinner, THU);
const ev = ds.filter((x) => E.formatClock(x.start).endsWith('PM') && x.kind !== 'sleep').map((x) => `${x.id} ${x.start}-${x.end}`);
check('block 1 ends at 7, the dinner fills 7 to 9, block 2 at 9 as usual', ev, ['settle 17:00-17:30', 'block1 17:30-19:00', 'busy 19:00-21:00', 'block2 21:00-22:15', 'sheet 22:15-23:00', 'walk 23:00-23:45', 'block3 23:45-00:00']);
check('the dinner shows by name; block 1 holds 90 minutes', [ds.find((x) => x.id === 'busy')?.label, ds.find((x) => x.id === 'block1')?.capacity], ['Company dinner', 90]);
check('no notification for the 7:45 PM session that is not happening', E.nudgesDue(dinner, at(THU, '19:45')).length, 0);
const work = E.todayWork(dinner, THU);
truthy('what no longer fits continues tomorrow, nothing is dropped', E.scheduleFor(dinner, THU, work.items).overflow.length > 0);
const split = structuredClone(eve);
E.setBusy(split, THU, { start: '18:00', end: '18:30', label: 'Call' });
check('a short window inside a block splits it around the window', E.slotsFor(split, THU).filter((x) => x.id.startsWith('block1') || x.id === 'busy').map((x) => `${x.id} ${x.start}-${x.end}`), ['block1 17:30-18:00', 'busy 18:00-18:30', 'block1~2 18:30-19:30']);
E.setBusy(dinner, THU, null);
check('removed: the usual evening is back', [E.slotsFor(dinner, THU).some((x) => x.id === 'busy'), dinner.dayEdits[THU] ?? null], [false, null]);
check('a hostile busy window parses to nothing', E.parseState({ dayEdits: { [THU]: { busy: { start: 'x', end: '21:00' } } } }).dayEdits, {});

console.log('\n=== Today, as he asked: no run this morning, dinner 7 to 9 PM ===');
const fresh = structuredClone(eve);
const dinnerOff = (st, date) => E.pendingOneOffs(st, date).filter((o) => o.id === '2026-12-03-company-dinner');
check('on Day 1 the dinner one-off is pending; the day after it is not', [dinnerOff(fresh, THU).length, dinnerOff(fresh, FRI).length], [1, 0]);
E.applyOneOffs(fresh, E.pendingOneOffs(fresh, THU));
check('applied: the run is a rest, the dinner is blocked out, recorded once', [fresh.exerciseOverrides[THU], fresh.dayEdits[THU]?.busy, fresh.applied.filter((id) => id === '2026-12-03-company-dinner').length], ['rest', { start: '19:00', end: '21:00', label: 'Company dinner' }, 1]);
check('his courses are untouched by it', [fresh.program.phase, fresh.program.startedOn], ['general', THU]);
check('it never runs twice, even if he removes the dinner', (() => { E.setBusy(fresh, THU, null); return [E.pendingOneOffs(fresh, THU).length, fresh.dayEdits[THU]?.busy ?? null]; })(), [0, null]);

console.log('\n=== Surprise prep stays paused: the courses are the programme ===');
// The wipe: a copy an epoch migrated, untouched since, carries no timestamp. The next update must migrate it, not wipe it.
const untouched = E.parseState({ ...JSON.parse(JSON.stringify(eve)), dataEpoch: 8, updatedAt: new Date(0).toISOString() });
const healed = E.freshForNewEpoch(untouched, THU, at(THU, '07:00'), THU);
check('an untouched migrated copy keeps Day 1, its ticks and the courses', [healed.program.startedOn, healed.program.phase, Object.keys(healed.foundation).length], [THU, 'general', 3]);
const blankCopy = E.parseState({});
check('a blank copy defaults to the courses, not surprise prep', [blankCopy.program.phase, E.todayWork(blankCopy, THU).phase, E.dayModeFor(blankCopy, THU)], ['general', 'general', 'general']);
check('its preview is Apna AI/ML and Java DSA, no prep set', [...new Set(E.todayWork(blankCopy, THU).items.map((i) => i.kind))].filter((k) => k === 'amazon' || k === 'ai' || k === 'alpha').sort(), ['ai', 'alpha']);
const started = structuredClone(blankCopy);
E.startProgram(started, THU);
check('Start Day 1 starts the courses; prep stays paused', [started.program.phase, started.program.startedOn, started.program.generalStartedOn, Boolean(started.program.amazonPausedOn)], ['general', THU, THU, true]);
check('only an explicit resume keeps surprise prep on', [E.parseState({ program: { phase: 'amazon', startedOn: THU } }).program.phase, E.parseState({ program: { startedOn: THU } }).program.phase], ['amazon', 'general']);
const prepped = E.parseState({ ...JSON.parse(JSON.stringify(eve)), program: { ...eve.program, phase: 'amazon', startedOn: '2026-12-06', generalStartedOn: '2026-12-06', amazonPausedOn: undefined }, amazon: { ...eve.amazon, items: { 'two-sum': { doneOn: FRI, outcome: 'independent', revisitOn: '2026-12-11', revisits: 0 } } } });
const back = structuredClone(prepped);
E.applyOneOffs(back, E.pendingOneOffs(back, '2026-12-06').filter((o) => o.id === '2026-12-03-courses-not-prep'));
check('if prep came back, the one-off pauses it again: courses, Day 1 on this epoch’s day (5 Dec)', [back.program.phase, back.program.startedOn, back.program.generalStartedOn, Boolean(back.program.amazonPausedOn)], ['general', E.EPOCH_DAY1, E.EPOCH_DAY1, true]);
check('and keeps every prep log', Object.keys(back.amazon.items), ['two-sum']);
const day1 = structuredClone(eve);
day1.days[THU] = { planned: ['a', 'b'], completed: [] };
const rc = E.realityCheck(day1, THU, 19 * 60 + 45);
check('Day 1, block 1 gone by empty: a today-only line, no yesterday', [rc.tone, /yesterday|last day/i.test(rc.line)], ['slipping', false]);

console.log('\n=== The ring is loud from the first second ===');
const { build } = await import('esbuild');
const bundled = await build({ entryPoints: ['src/lib/alarm-sound.ts'], bundle: true, format: 'esm', write: false, platform: 'neutral' });
const sound = await import(`data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString('base64')}`);
const ring = sound.alarmSamples();
const rms = (a) => Math.sqrt(a.reduce((n, x) => n + x * x, 0) / a.length);
const peak = (a) => a.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
check('average level at least 0.4 of full scale (the first ring was 0.19)', rms(ring) >= 0.4, true);
check('already loud in the first three seconds (the first ring was 0.07)', rms(ring.subarray(0, sound.RATE * 3)) >= 0.35, true);
check('peaks just under full scale, never clipped', [peak(ring) <= 0.99, peak(ring) >= 0.95], [true, true]);
check('the keep-alive is a whisper', peak(sound.keepAliveSamples()) <= 0.005, true);
console.log(`      ring rms ${rms(ring).toFixed(3)}, first 3 s ${rms(ring.subarray(0, sound.RATE * 3)).toFixed(3)}`);

console.log(fail ? `\n${fail} DAY CHECK(S) FAILED` : '\nALL DAY CHECKS PASSED');
process.exit(fail ? 1 : 0);
