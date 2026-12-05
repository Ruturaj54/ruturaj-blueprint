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
const r = E.freshForNewEpoch(old, RESTART, new Date(`${RESTART}T15:20:00+05:30`), RESTART);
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
// Since 1 Dec Apna has block 1 and the 19:45 session; design gets that session once Apna is done.
check('Apna in both evening sessions closes Course 1 on 5 Jan (Installation and Terminal optional), before the mark', [f.course1.date, f.course1.date <= r.settings.twoYearMark], ['2027-01-05', true]);
check('design waits for Apna: the P0 topics close on 16 Jan, a day past the mark', f.designP0.date, '2027-01-16');
const alphaDone = structuredClone(r);
for (const subject of E.FOUNDATION_SUBJECTS) if (subject.tier === 0) for (const m of subject.milestones) alphaDone.foundation[m.id] = true;
check('once Alpha is done, its block joins the sheet', [E.sheetMinutesOn(r, MON), E.sheetMinutesOn(alphaDone, MON)], [45, 120]);
check('and no AI module spills into it: one each in block 1 and at 19:45', E.todayWork(alphaDone, MON).items.filter((i) => i.kind === 'ai').length, 2);
const apnaDone = structuredClone(r);
for (const subject of E.FOUNDATION_SUBJECTS) if (subject.tier === 1) for (const m of subject.milestones) apnaDone.foundation[m.id] = true;
const after1 = (st) => E.slotsFor(st, MON).filter((x) => x.start >= '19:30' && x.start < '20:30').map((x) => x.id);
check('after block 1: a break, then Apna while it runs, system design once it is done', [after1(r), after1(apnaDone)], [['eve-break', 'eve-ai'], ['eve-break', 'eve-design']]);
check('Java DSA at this pace: 25 Jan', E.switchForecast(r, MON).alpha.date, '2027-01-25');
check('a weekday plans the DSA sheet: re-solves first, then new problems', E.todayWork(r, MON).extras.filter((e) => e.kind === 'sheet').map((e) => e.id), ['two-sum', 'best-time-to-buy-and-sell-stock']);
const hinted = structuredClone(r);
hinted.amazon.items['two-sum'] = { doneOn: '2026-11-27', outcome: 'hint', revisitOn: MON, revisits: 0 };
check('a due cold re-solve leads the sheet', E.todayWork(hinted, MON).extras.filter((e) => e.kind === 'sheet')[0]?.id, 'rev:two-sum');

console.log('\n=== System design every weekday evening, two hours on Saturday ===');
const SAT = '2026-12-05';
const sat = E.todayWork(r, SAT);
check('Saturday lists the first topics in study order', sat.extras.map((e) => e.id), ['sd-method', 'sd-estimate']);
truthy('and they are planned, so they score', sat.extras.every((e) => sat.plannedIds.includes(e.id)));
check('a weekday holds the sheet; a design topic joins once Apna is done', [E.todayWork(r, MON).extras.map((e) => e.kind), E.todayWork(apnaDone, MON).extras.map((e) => e.kind)], [['sheet', 'sheet'], ['sheet', 'sheet', 'design']]);
const designDone = structuredClone(r);
E.tickExtra(designDone, { id: 'sd-method', kind: 'design' }, true, SAT, sat.plannedIds);
check('a ticked topic lands on the record and the day log', [designDone.foundation['sd-method'], designDone.days[SAT].completed], [true, ['sd-method']]);
check('and stays in that day’s list', E.todayWork(designDone, SAT).extras.map((e) => e.id), ['sd-method', 'sd-estimate']);
check('the next Saturday starts after it', E.todayWork(designDone, '2026-12-12').extras[0]?.id, 'sd-estimate');
const fc = E.designForecast(r, MON);
check('two hours a week while Apna runs, 5 h 45 from the day after it closes', [fc.weekly, fc.fullFrom, fc.weeklyFull], [120, '2027-01-06', 345]);
truthy('the P0 forecast comes before the end of the list', fc.p0Date < fc.allDate);
check('P0 closes on 16 Jan at this pace', fc.p0Date, '2027-01-16');
check('with Apna done the pace is the full week again', [E.designForecast(apnaDone, MON).weekly, E.designForecast(apnaDone, MON).fullFrom], [345, null]);

console.log('\n=== Stories wait for 3 Jan, then two each Sunday ===');
check('no stories on a Sunday in December', E.todayWork(r, '2026-12-06').extras.filter((e) => e.kind === 'story').length, 0);
const sun = E.todayWork(r, '2027-01-03');
check('two stories on Sun 3 Jan', sun.extras.filter((e) => e.kind === 'story').length, 2);
check('about ten are ready before interviews begin', E.storiesBefore(r, '2027-02-05'), 10);
const sunSlots = E.slotsFor(r, '2027-01-03').map((x) => x.id);
truthy('the stories block replaces the Sunday lecture from then', sunSlots.includes('sun-stories') && !sunSlots.includes('sun-lecture'));
truthy('before then, the Sunday lecture stays', E.slotsFor(r, '2026-12-06').map((x) => x.id).includes('sun-lecture'));

console.log('\n=== Not done, said out loud ===');
{
  const x = structuredClone(r);
  const mon = E.todayWork(x, MON);
  x.days[MON] = { planned: mon.plannedIds, completed: ['recall'] };
  E.setMissed(x, MON, 'ap-06', true, mon.plannedIds);
  check('a crossed task is recorded and stays open', [...E.missedIds(x, MON)], ['ap-06']);
  truthy('it still counts against the day', E.dayScore(x, MON) < 50);
  check('and comes back first tomorrow', E.todayWork(x, '2026-12-01').items.find((i) => i.kind === 'ai')?.id, 'ap-06');
  x.days[MON].completed.push('ap-06');
  check('ticking it afterwards wins over the cross', E.missedIds(x, MON).size, 0);
  E.setMissed(x, MON, 'ap-06', false, mon.plannedIds);
  check('clearing the cross removes the record', x.days[MON].missed ?? null, null);
  const back = E.parseState(JSON.parse(JSON.stringify({ ...x, days: { [MON]: { planned: ['a', 'b'], completed: ['a'], missed: ['b', 7] } } })));
  check('parse keeps the crosses as strings only', back.days[MON].missed, ['b']);
}

console.log('\n=== The reality check: praise when consistent, hard truths when not ===');
{
  const withDays = (scores) => {
    const x = structuredClone(r);
    scores.forEach(([date, hits]) => {
      x.days[date] = { planned: ['a', 'b', 'c', 'd'], completed: ['a', 'b', 'c', 'd'].slice(0, hits) };
    });
    return x;
  };
  const DEC1 = '2026-12-01';
  check('no finished day yet is a fresh start', E.realityCheck(r, RESTART).tone, 'fresh');
  check('two full days is strong', E.realityCheck(withDays([[RESTART, 4], [MON, 4]]), DEC1).tone, 'strong');
  check('half done is steady', E.realityCheck(withDays([[RESTART, 2], [MON, 2]]), DEC1).tone, 'steady');
  check('a quarter done is slipping', E.realityCheck(withDays([[RESTART, 1], [MON, 1]]), DEC1).tone, 'slipping');
  check('nothing done is off', E.realityCheck(withDays([[RESTART, 0], [MON, 0]]), DEC1).tone, 'off');
  const empty = withDays([[RESTART, 4], [MON, 4]]);
  empty.days[DEC1] = { planned: ['a', 'b'], completed: [] };
  check('an empty evening after block 1 drags strong down to slipping', E.realityCheck(empty, DEC1, 20 * 60).tone, 'slipping');
  check('before block 1 ends it is still judged on the last days', E.realityCheck(empty, DEC1, 18 * 60).tone, 'strong');
  const full = withDays([[RESTART, 0], [MON, 0]]);
  full.days[DEC1] = { planned: ['a', 'b'], completed: ['a', 'b'] };
  check('a finished plan today lifts even an off week to strong', E.realityCheck(full, DEC1, 23 * 60).tone, 'strong');
  const a = E.realityCheck(withDays([[RESTART, 1], [MON, 1]]), DEC1);
  check('the same day always gets the same line', E.realityCheck(withDays([[RESTART, 1], [MON, 1]]), DEC1).line, a.line);
  truthy('the headline gives the real numbers', /Last 2 days: 25% of the plan done/.test(a.headline));
}

console.log('\n=== Phone notifications: what goes out when ===');
{
  const at = (iso, hhmm) => new Date(`${iso}T${hhmm}:00+05:30`);
  const ids = (st, d) => E.nudgesDue(st, d).map((n) => n.id);
  const x = structuredClone(r);
  const mon = E.todayWork(x, MON);
  x.days[MON] = { planned: mon.plannedIds, completed: [] };
  const first = E.nudgesDue(x, at(MON, '17:30')).find((n) => n.id === 'start:block1');
  check('17:30: block 1 starts, named and with its first task', [first?.title, /^First: /.test(first?.body ?? '')], ['5:30 PM · AI track — revise, then the next module', true]);
  check('17:45 with nothing open: the idle nudge', ids(x, at(MON, '17:45')), ['nudge:idle']);
  const working = structuredClone(x);
  working.days[MON].completed = ['recall'];
  check('17:45 with something ticked: quiet', ids(working, at(MON, '17:45')), []);
  check('08:00: the run', ids(x, at(MON, '08:00')), ['run']);
  check('19:45 Apna again, 21:00 Java DSA, 22:15 the sheet', [ids(x, at(MON, '19:45')), ids(x, at(MON, '21:00')), ids(x, at(MON, '22:15'))], [['start:eve-ai'], ['start:block2'], ['start:sheet']]);
  const late = structuredClone(x);
  late.exerciseOverrides[MON] = 'evening';
  check('a run moved to the evening: nothing at 08:00, the run at 19:30', [ids(late, at(MON, '08:00')), ids(late, at(MON, '19:30'))], [[], ['run']]);
  const close = E.nudgesDue(x, at(MON, '23:45'))[0];
  check('23:45: the day close with the count', [close?.id, close?.title], ['close', `0 of ${mon.plannedIds.length} done today`]);
  check('after midnight: lights out, nothing more', ids(x, at('2026-12-01', '00:30')), []);
  check('between events: nothing', ids(x, at(MON, '18:05')), []);
  check('before Day 1: nothing', E.nudgesDue(E.parseState({}), at(MON, '17:30')).length, 0);
}

console.log('\n=== Course 3 · AI Engineering: the roadmap steps, after Apna and 5ME ===');
{
  const c3 = E.FOUNDATION_SUBJECTS.filter((x) => x.tier === 4);
  const mand = c3.flatMap((x) => x.milestones.filter((m) => m.mandatory));
  check('Course 3 subjects, in order', c3.map((x) => x.id), ['ae-ship', 'ae-agents', 'ae-prompt', 'ae-mlops', 'ae-hf', 'ae-karpathy', 'ae-extra']);
  truthy('every lesson but the capstone build has a link to where to learn it', mand.filter((m) => !m.link).every((m) => m.id.startsWith('ae-capstone')));
  truthy('every link is https', c3.flatMap((x) => x.milestones).every((m) => !m.link || m.link.url.startsWith('https://')));
  const courseDone = structuredClone(r);
  for (const sub of E.FOUNDATION_SUBJECTS) if (sub.tier === 1 || sub.tier === 2) for (const m of sub.milestones) courseDone.foundation[m.id] = true;
  check('with Apna and 5ME done, the AI track opens Course 3, not practice', E.todayWork(courseDone, MON).items.find((i) => i.kind === 'ai')?.id, 'ae-fastapi-1');
  check('the plan lists the courses Apna, 5ME, Course 3, practice, then Java DSA', E.courseProgress(r, 2).map((c) => c.tier), [1, 2, 4, 3, 0]);
  const all = E.FOUNDATION_SUBJECTS.flatMap((x) => x.milestones);
  truthy('watch + practice + notes always adds up to the lesson’s time', all.every((m) => { const t = E.timeSplit(m.estMinutes, m.proof); return t.watch + t.practice + t.notes === m.estMinutes || t.practice === 0; }));
  check('a 90-minute Apna lesson: watch 55, practice 20, notes 15', E.timeSplit(90, 'watch'), { watch: 55, notes: 15, practice: 20 });
}

console.log(fail ? `\n${fail} SWITCH CHECK(S) FAILED` : '\nALL SWITCH CHECKS PASSED');
process.exit(fail ? 1 : 0);
