// Switch-plan checks against the generated bundle: the four phases around
// two years in the current role, the countdown line the morning mail uses,
// the course comparison behind "Balance for the switch", system design on
// Saturdays and stories on Sundays from his start date. Run: npm run verify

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

console.log('\n=== The courses against the mark: sprint on or balanced ===');
const cmp = E.sprintComparison(r, MON);
truthy('balanced closes Java DSA before the mark', cmp.off.alpha.date && cmp.off.alpha.date <= r.settings.twoYearMark);
truthy('with the sprint, Java DSA runs past the mark', cmp.on.alpha.date && cmp.on.alpha.date > r.settings.twoYearMark);
truthy('the sprint still finishes Course 1 sooner', cmp.on.course1.date < cmp.off.course1.date);
check('so balanced closes both courses first', cmp.better, false);

console.log('\n=== System design on Saturdays ===');
const SAT = '2026-12-05';
const sat = E.todayWork(r, SAT);
check('Saturday lists the first topics in study order', sat.extras.map((e) => e.id), ['sd-method', 'sd-estimate']);
truthy('and they are planned, so they score', sat.extras.every((e) => sat.plannedIds.includes(e.id)));
check('nothing extra on a weekday', E.todayWork(r, MON).extras.length, 0);
const designDone = structuredClone(r);
E.tickExtra(designDone, { id: 'sd-method', kind: 'design' }, true, SAT, sat.plannedIds);
check('a ticked topic lands on the record and the day log', [designDone.foundation['sd-method'], designDone.days[SAT].completed], [true, ['sd-method']]);
check('and stays in that day’s list', E.todayWork(designDone, SAT).extras.map((e) => e.id), ['sd-method', 'sd-estimate']);
check('the next Saturday starts after it', E.todayWork(designDone, '2026-12-12').extras[0]?.id, 'sd-estimate');
const fc = E.designForecast(r, MON);
check('two hours of design a week', fc.weekly, 120);
truthy('the P0 forecast is a Saturday, before the end of the list', E.weekdayOf(fc.p0Date) === 6 && fc.p0Date < fc.allDate);
check('P0 closes on Sat 6 Feb at this pace', fc.p0Date, '2027-02-06');

console.log('\n=== Stories wait for 3 Jan, then two each Sunday ===');
check('no stories on a Sunday in December', E.todayWork(r, '2026-12-06').extras.length, 0);
const sun = E.todayWork(r, '2027-01-03');
check('two stories on Sun 3 Jan', sun.extras.map((e) => e.kind), ['story', 'story']);
check('about ten are ready before interviews begin', E.storiesBefore(r, '2027-02-05'), 10);
const sunSlots = E.slotsFor(r, '2027-01-03').map((x) => x.id);
truthy('the stories block replaces the Sunday lecture from then', sunSlots.includes('sun-stories') && !sunSlots.includes('sun-lecture'));
truthy('before then, the Sunday lecture stays', E.slotsFor(r, '2026-12-06').map((x) => x.id).includes('sun-lecture'));

console.log(fail ? `\n${fail} SWITCH CHECK(S) FAILED` : '\nALL SWITCH CHECKS PASSED');
process.exit(fail ? 1 : 0);
