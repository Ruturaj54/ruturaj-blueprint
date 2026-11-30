// Switch-plan checks against the generated bundle: the four phases around
// two years in the current role, the countdown line the morning mail uses,
// the forecast against the mark, the daily DSA sheet and system design, and
// stories on Sundays from his start date. Run: npm run verify

import * as E from '../netlify/functions/_shared/engine.mjs';

let fail = 0;
const check = (label, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) fail += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label.padEnd(58)} ${JSON.stringify(actual)}${ok ? '' : `   (expected ${JSON.stringify(expected)})`}`);
};
const truthy = (label, v) => check(label, Boolean(v), true);

// The real restart: prep paused on Sun 29 Nov 2026 at 15:20, three Apna modules already done.
const RESTART = '2026-11-29';
const MON = '2026-11-30';
const old = E.parseState({
  dataEpoch: 6,
  updatedAt: '2026-11-28T10:00:00.000Z',
  program: { startedOn: '2026-11-23', phase: 'amazon', amazonWindowDays: 28, amazonExtendedDays: 0 },
  foundation: { 'ap-03': true, 'ap-04': true, 'ap-05': true },
  settings: { settingsVersion: 3 },
});
const r = E.freshForNewEpoch(old, RESTART, new Date(`${RESTART}T15:20:00+05:30`));
E.configureMission(r.program.generalStartedOn);

console.log('\n=== The four phases around two years in the current role ===');
const plan = E.switchPlan(r, MON);
check('the mark defaults to 15 Jan 2027, stories to 3 Jan', [r.settings.twoYearMark, r.settings.storiesFrom], ['2027-01-15', '2027-01-03']);
check(
  'build, package, apply, interview',
  plan.phases.map((p) => [p.id, p.from, p.to]),
  [
    ['build', RESTART, '2027-01-02'],
    ['package', '2027-01-03', '2027-01-14'],
    ['apply', '2027-01-15', '2027-02-04'],
    ['interview', '2027-02-05', E.TARGET_DATE],
  ],
);
check('46 days to the mark on Mon 30 Nov', plan.daysToMark, 46);
check('today is in Build', plan.current?.id, 'build');
check('10 Jan is in Package', E.switchPlan(r, '2027-01-10').current?.id, 'package');
check('after the target there is no phase', E.switchPlan(r, '2027-03-05').current, null);
check(
  'the mail line counts down',
  E.switchLine(r, MON),
  '46 days to two years in your current role (15 Jan). Now: build the skills, to 2 Jan.',
);
check('on the day itself', E.switchLine(r, '2027-01-15'), 'Two years in your current role today. Now: apply, to 4 Feb.');
const moved = { ...r, settings: { ...r.settings, twoYearMark: '2027-02-01', storiesFrom: '2027-01-17' } };
check('moving the mark moves the phases', E.switchPhases(moved, MON).map((p) => p.from), [RESTART, '2027-01-17', '2027-02-01', '2027-02-22']);

console.log('\n=== Steps tick once and survive a reload ===');
const ticked = structuredClone(r);
E.setSwitchStep(ticked, 'sw-notice', true, MON);
check('a ticked step is counted', E.switchPlan(ticked, MON).stepsDone, 1);
const back = E.parseState(JSON.parse(JSON.stringify({ ...ticked, switchSteps: { ...ticked.switchSteps, junk: 'not a date' } })));
check('parse keeps dated steps and drops junk', back.switchSteps, { 'sw-notice': MON });
E.setSwitchStep(ticked, 'sw-notice', false, MON);
check('unticking removes it', ticked.switchSteps, {});

console.log('\n=== Ready by the mark? ===');
const f = E.switchForecast(r, MON);
truthy('every part has a forecast', [f.course1, f.alpha, f.sheetCore, f.designP0].every((x) => x.date));
truthy('three hours of AI a day closes Course 1 before the mark', f.course1.date <= r.settings.twoYearMark);
truthy('45 minutes a night closes the P0 design topics before the mark', f.designP0.date <= r.settings.twoYearMark);
const alphaDone = structuredClone(r);
for (const subject of E.FOUNDATION_SUBJECTS) if (subject.tier === 0) for (const m of subject.milestones) alphaDone.foundation[m.id] = true;
check('once Alpha is done, its block joins the sheet', [E.sheetMinutesOn(r, MON), E.sheetMinutesOn(alphaDone, MON)], [45, 120]);
check('and no AI module spills into it', E.todayWork(alphaDone, MON).items.filter((i) => i.kind === 'ai').length, 2);
const apnaDone = structuredClone(r);
for (const subject of E.FOUNDATION_SUBJECTS) if (subject.tier === 1) for (const m of subject.milestones) apnaDone.foundation[m.id] = true;
check('while Apna runs, the hour after midnight is AI; once it is done, DSA', [E.slotsFor(r, MON).find((x) => x.id.startsWith('night-') && x.id !== 'night-design')?.study, E.slotsFor(apnaDone, MON).find((x) => x.id === 'night-dsa')?.study], ['course', 'dsa']);
check('the forecast plays that forward: Java DSA by 17 Jan', E.switchForecast(r, MON).alpha.date, '2027-01-17');
check('a weekday plans the DSA sheet: re-solves first, then new problems', E.todayWork(r, MON).extras.filter((e) => e.kind === 'sheet').map((e) => e.id), ['two-sum', 'best-time-to-buy-and-sell-stock']);
const hinted = structuredClone(r);
hinted.amazon.items['two-sum'] = { doneOn: '2026-11-27', outcome: 'hint', revisitOn: MON, revisits: 0 };
check('a due cold re-solve leads the sheet', E.todayWork(hinted, MON).extras.filter((e) => e.kind === 'sheet')[0]?.id, 'rev:two-sum');

console.log('\n=== System design every night, two hours on Saturday ===');
const SAT = '2026-12-05';
const sat = E.todayWork(r, SAT);
check('Saturday lists the first topics in study order', sat.extras.map((e) => e.id), ['sd-method', 'sd-estimate']);
truthy('and they are planned, so they score', sat.extras.every((e) => sat.plannedIds.includes(e.id)));
check('a weekday holds the sheet and one design topic after midnight', E.todayWork(r, MON).extras.map((e) => e.kind), ['sheet', 'sheet', 'design']);
const designDone = structuredClone(r);
E.tickExtra(designDone, { id: 'sd-method', kind: 'design' }, true, SAT, sat.plannedIds);
check('a ticked topic lands on the record and the day log', [designDone.foundation['sd-method'], designDone.days[SAT].completed], [true, ['sd-method']]);
check('and stays in that day’s list', E.todayWork(designDone, SAT).extras.map((e) => e.id), ['sd-method', 'sd-estimate']);
check('the next Saturday starts after it', E.todayWork(designDone, '2026-12-12').extras[0]?.id, 'sd-estimate');
const fc = E.designForecast(r, MON);
check('45 minutes a weeknight and two hours on Saturday', fc.weekly, 345);
truthy('the P0 forecast comes before the end of the list', fc.p0Date < fc.allDate);
check('P0 closes on 23 Dec at this pace', fc.p0Date, '2026-12-23');

console.log('\n=== Stories wait for 3 Jan, then two each Sunday ===');
check('no stories on a Sunday in December', E.todayWork(r, '2026-12-06').extras.filter((e) => e.kind === 'story').length, 0);
const sun = E.todayWork(r, '2027-01-03');
check('two stories on Sun 3 Jan', sun.extras.filter((e) => e.kind === 'story').length, 2);
check('about ten are ready before interviews begin', E.storiesBefore(r, '2027-02-05'), 10);
const sunSlots = E.slotsFor(r, '2027-01-03').map((x) => x.id);
truthy('the stories block replaces the Sunday lecture from then', sunSlots.includes('sun-stories') && !sunSlots.includes('sun-lecture'));
truthy('before then, the Sunday lecture stays', E.slotsFor(r, '2026-12-06').map((x) => x.id).includes('sun-lecture'));

console.log(fail ? `\n${fail} SWITCH CHECK(S) FAILED` : '\nALL SWITCH CHECKS PASSED');
process.exit(fail ? 1 : 0);
