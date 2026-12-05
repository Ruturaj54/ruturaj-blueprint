// Checks for the day he set on 5 Dec 2026, against the generated bundle:
// Day 1 on Sat 5 Dec (epoch 10) with a late lecture after the run, weekend
// alarms with the weekend wake-up, the daily stack, places for the free
// weekend time, and the reality check with his own numbers. Run: npm run verify

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as E from '../netlify/functions/_shared/engine.mjs';

let fail = 0;
const check = (label, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) fail += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label.padEnd(58)} ${JSON.stringify(actual)}${ok ? '' : `   (expected ${JSON.stringify(expected)})`}`);
};
const at = (iso, hhmm) => new Date(`${iso}T${hhmm}:00+05:30`);
const SAT = '2026-12-05';
const SUN = '2026-12-06';
const MON = '2026-12-07';

// His blob before this version: epoch 9, Day 1 on 3 Dec, a few Apna modules done, nothing studied today.
const epoch9 = () =>
  E.parseState({
    dataEpoch: 9,
    updatedAt: '2026-12-04T10:00:00.000Z',
    program: { startedOn: '2026-12-03', phase: 'general', generalStartedOn: '2026-12-03', amazonPausedOn: '2026-11-29', amazonWindowDays: 28, amazonExtendedDays: 0 },
    foundation: { 'ap-03': true, 'ap-04': true, 'ap-05': true },
    settings: { settingsVersion: 5 },
    days: { '2026-12-03': { planned: ['ap-06'], completed: [] } },
  });

console.log('\n=== Day 1 is Saturday 5 December (epoch 10), after the run ===');
check('epoch 10, Day 1 on 5 Dec', [E.DATA_EPOCH, E.EPOCH_DAY1], [10, SAT]);
const back = E.freshForNewEpoch(epoch9(), SAT, at(SAT, '22:05'));
check('opened at 10:05 PM: Day 1 today, a late kickoff from 10 PM', [back.program.startedOn, back.program.kickoff], [SAT, { date: SAT, from: '22:00' }]);
check('course ticks stay, old day logs go', [Object.keys(back.foundation), Object.keys(back.days)], [['ap-03', 'ap-04', 'ap-05'], []]);
const tonight = E.slotsFor(back, SAT).map((s) => `${s.id} ${s.start}-${s.end}`);
const lecture = E.scheduleFor(back, SAT, E.todayWork(back, SAT).items).slots.find((s) => s.id === 'k-late');
check('tonight: one 90-minute lecture, the night routine, sleep to 9 AM', tonight, ['k-late 22:00-23:30', 'k-late-plan 23:30-00:00', 'k-sleep 00:00-09:00']);
check('the module fits its block whole', [lecture.items.length, lecture.used <= lecture.capacity], [1, true]);
check('opened at 10:40 PM: the lecture is pulled back to 10:15', E.kickoffFor(at(SAT, '22:40'), SAT, back.settings), { date: SAT, from: '22:15' });
check('the lecture block holds Apna AI/ML', [...new Set(lecture.items.map((i) => i.kind))], ['ai']);
check('opened at 4 PM a Saturday still gets the afternoon kickoff', E.kickoffFor(at(SAT, '16:05'), SAT, back.settings), { date: SAT, from: '16:00' });
check('too close to lights out (11 PM): no kickoff, tomorrow is the start', E.kickoffFor(at(SAT, '23:00'), SAT, back.settings) ?? null, null);
check('a weekday never gets one', E.kickoffFor(at(MON, '18:00'), MON, back.settings) ?? null, null);

console.log('\n=== Sunday: study untouched, time for himself and friends ===');
const sun = E.dressSlots(E.slotsFor(back, SUN), SUN, back.settings);
const byId = (id) => sun.find((s) => s.id === id);
check('the Sunday startup block is one hour', [byId('sun-freelance').start, byId('sun-freelance').end], ['17:30', '18:30']);
check('the walk is somewhere green, the free slot somewhere with friends', [byId('sun-move').label.startsWith('Recovery walk · '), byId('sun-free').label.startsWith('Your time · friends · ')], [true, true]);
check('an after-dark one-hour slot never suggests a long ride', E.PLACES.find((p) => byId('sun-free').label.endsWith(p.name)).kind, 'hangout');
const study = (slots) => slots.filter((s) => s.kind === 'study' && s.capacity > 0).reduce((n, s) => n + s.capacity, 0);
check('Sunday study is untouched: 6 h (3 h AI, Alpha, sheet, lecture)', study(E.slotsFor(back, SUN)), 360);
const o1 = E.outingFor(SAT);
const o2 = E.outingFor('2026-12-12');
check('the weekend places rotate week to week', o1.solo.id !== o2.solo.id && o1.friends.id !== o2.friends.id, true);
check('Saturday’s and Sunday’s own spots differ', o1.saturdaySolo.id !== o1.solo.id, true);

console.log('\n=== Weekend alarms follow the weekend wake-up ===');
const S = { alarmTimes: ['07:30', '07:35', '07:40', '07:45'], wakeTime: '07:45', weekendWakeTime: '09:00' };
check('Sunday: 7:30 to 7:45 become 8:45 to 9:00', E.alarmTimesOn(S, SUN), ['08:45', '08:50', '08:55', '09:00']);
check('Sunday 7:31 is quiet; 8:46 rings the 8:45', [E.dueAlarm(S, {}, at(SUN, '07:31')), E.dueAlarm(S, {}, at(SUN, '08:46'))], [null, { date: SUN, time: '08:45' }]);
check('Monday is back to 7:30', E.dueAlarm(S, {}, at(MON, '07:31')), { date: MON, time: '07:30' });
check('armed tonight, the phone schedules Sunday 8:45 first', E.upcomingAlarms(S, {}, at(SAT, '23:50'))[0], { date: SUN, time: '08:45' });
check('an afternoon alarm is never moved', E.alarmTimesOn({ ...S, alarmTimes: ['15:00'] }, SUN), ['15:00']);
check('no weekend wake-up set: nothing moves', E.alarmTimesOn({ alarmTimes: ['07:30'] }, SUN), ['07:30']);

console.log('\n=== The daily stack: private names, reminders until ticked ===');
const named = structuredClone(back);
named.settings.stackNight = 'Test night name';
const night = E.dressSlots(E.slotsFor(named, SAT), SAT, named.settings).find((s) => s.id === 'k-late-plan');
check('his own name replaces the generic night label', night.label.startsWith('Test night name'), true);
const wk = structuredClone(back);
wk.program.kickoff = undefined;
const amIds = (s, t) => E.nudgesDue(s, at(MON, t)).map((n) => n.id);
check('Monday 7:45 AM: the morning stack reminder', amIds(wk, '07:46').includes('stack:am'), true);
wk.habits[MON] = ['stack-am'];
check('ticked already: no reminder', amIds(wk, '07:46').includes('stack:am'), false);
const close = E.nudgesDue(wk, at(MON, '23:46')).find((n) => n.id === 'close');
check('the day close carries the night stack and the alarm', [/Night supplement/.test(close?.body ?? ''), /arm the alarm/.test(close?.body ?? '')], [true, true]);
const names = /ashwagandha|shilajit/i;
const walk = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
check('no supplement names in the public source', walk('src').filter((f) => names.test(readFileSync(f, 'utf8'))), []);

console.log('\n=== The reality check uses his own numbers ===');
const idle = structuredClone(back);
idle.program.kickoff = undefined;
idle.program.startedOn = '2026-12-01';
for (const d of ['2026-12-02', '2026-12-03', '2026-12-04']) idle.days[d] = { planned: ['a', 'b', 'c'], completed: [] };
const rc = E.realityCheck(idle, SAT, 20 * 60);
check('three empty days: off, with the days to the mark and Apna left', [rc.tone, /days to your two-year mark/.test(rc.line), /Apna modules left/.test(rc.line)], ['off', true, true]);

console.log(fail ? `\n${fail} DEC 5 CHECK(S) FAILED` : '\nALL DEC 5 CHECKS PASSED');
process.exit(fail ? 1 : 0);
