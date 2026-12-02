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
const THU = E.EPOCH_DAY1;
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
const eve = E.freshForNewEpoch(blob(), WED, at(WED, '22:30'));
check('Day 1 is 3 Dec', [THU, E.DATA_EPOCH], ['2026-12-03', 9]);
check('opened on Wed 2 Dec: Day 1 tomorrow, no kickoff, no old logs', [eve.program.startedOn, eve.program.generalStartedOn, eve.program.kickoff ?? null, Object.keys(eve.days)], [THU, THU, null, []]);
check('course ticks stay', Object.keys(eve.foundation), ['ap-03', 'ap-04', 'ap-05']);
const evening = E.programInfo(eve, WED);
check('that evening previews Day 1: started, upcoming, Day 1', [evening.started, evening.upcoming, evening.day], [true, true, 1]);
check('the preview is the roadmap, not surprise prep', E.todayWork(eve, WED).phase, 'general');
check('nothing nudges the evening before', E.nudgesDue(eve, at(WED, '23:45')).length, 0);
check('on Day 1 it is live', [E.programInfo(eve, THU).upcoming, E.programInfo(eve, THU).day], [false, 1]);
const late = E.freshForNewEpoch(blob({ [THU]: { planned: ['ap-06'], completed: ['ap-06'] }, [FRI]: { planned: ['ap-07'], completed: [] } }), FRI, at(FRI, '18:30'));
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

console.log('\n=== The alarm ===');
const S = E.parseState({ settings: { settingsVersion: 5 } }).settings;
check('defaults: 7:30, 7:35, 7:40, 7:45; three sums; voice and bell on', [S.alarmTimes, S.alarmPuzzles, S.alarmVoice, S.studyBell], [['07:30', '07:35', '07:40', '07:45'], 3, true, true]);
const junk = E.parseState({ settings: { settingsVersion: 5, alarmTimes: ['07:40', 'x', '25:00', '06:50', '06:50', '07:00', '07:10', '07:20', '07:30'], alarmPuzzles: 9 } }).settings;
check('junk times dropped, the rest sorted, at most five; sums capped', [junk.alarmTimes, junk.alarmPuzzles], [['06:50', '07:00', '07:10', '07:20', '07:30'], 5]);
check('a timetable migration keeps his alarm', E.parseState({ settings: { settingsVersion: 4, alarmTimes: ['06:45'] } }).settings.alarmTimes, ['06:45']);
check('before 7:30 nothing rings', E.dueAlarm(S, {}, at(THU, '07:29')), null);
check('7:30 rings; at 7:41 the latest reached is 7:40', [E.dueAlarm(S, {}, at(THU, '07:30')), E.dueAlarm(S, {}, at(THU, '07:41'))], ['07:30', '07:40']);
check('unsolved, it rings for an hour after the last alarm, then stops', [E.dueAlarm(S, {}, at(THU, '08:45')), E.dueAlarm(S, {}, at(THU, '08:46'))], ['07:45', null]);
const up = { [THU]: { at: '07:31', alarm: '07:30', puzzles: 3 } };
check('solved this morning: the rest stay quiet', E.dueAlarm(S, up, at(THU, '07:40')), null);
check('at 11 PM the next alarm is tomorrow 7:30', E.nextAlarm(S, {}, at(WED, '23:00')), { date: THU, time: '07:30' });
check('after midnight it is still that morning', E.nextAlarm(S, {}, at(THU, '01:00')), { date: THU, time: '07:30' });
check('at 7:32 unsolved the next is 7:35; solved, tomorrow', [E.nextAlarm(S, {}, at(THU, '07:32')), E.nextAlarm(S, up, at(THU, '07:32'))], [{ date: THU, time: '07:35' }, { date: FRI, time: '07:30' }]);
check('11 PM to 7:30 is 8 h 30; 1 AM to 7:30 is 6 h 30', [E.minutesUntil({ date: THU, time: '07:30' }, at(WED, '23:00')), E.minutesUntil({ date: THU, time: '07:30' }, at(THU, '01:00'))], [510, 390]);
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const sums = Array.from({ length: 300 }, () => E.makePuzzle(rand));
const value = (p) => {
  const [a, op, b] = p.text.split(' ');
  return op === '+' ? Number(a) + Number(b) : op === '−' ? Number(a) - Number(b) : Number(a) * Number(b);
};
truthy('every sum is right, positive and under 200', sums.every((p) => value(p) === p.answer && p.answer > 0 && p.answer < 200));
check('plus, minus and times all come up', new Set(sums.map((p) => p.text.split(' ')[1])).size, 3);
const line = E.wakeLine(eve, THU, '07:32');
truthy('the wake-up line: the time, Day 1, the run and block 1', /up at 7:32 AM/.test(line) && /Day 1\./.test(line) && /Run at 8:00 AM/.test(line) && /block one at 5:30 PM/.test(line));
console.log(`      "${line}"`);
const logged = structuredClone(eve);
E.logWake(logged, THU, '07:32', '07:30', 3);
check('the morning is logged and survives a round trip', E.parseState(JSON.parse(JSON.stringify(logged))).wake[THU], { at: '07:32', alarm: '07:30', puzzles: 3 });
check('a hostile wake log parses to nothing', E.parseState({ wake: { [THU]: { at: 'soon' }, nope: { at: '07:00' } } }).wake, {});
const kick = E.nudgesDue(eve, at(THU, '17:30')).find((n) => n.id === 'start:block1');
check('the 5:30 PM notification: 12-hour title, a line that gets him going', [kick?.title.slice(0, 9), /the hour is yours: phone in the other room, start now\.$/.test(kick?.body ?? '')], ['5:30 PM ·', true]);
truthy('the 5:30 PM bell line names block 1', /^It's 5:30 PM\. Block one: .+\. Phone in the other room\. Let's go\.$/.test(E.bellLine(eve, THU) ?? ''));

console.log(fail ? `\n${fail} DAY CHECK(S) FAILED` : '\nALL DAY CHECKS PASSED');
process.exit(fail ? 1 : 0);
