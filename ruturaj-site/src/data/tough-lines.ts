/**
 * The reality check, in his words: "if I am inconsistent the words must hurt,
 * if I am consistent you must appreciate." Hard truths, consequences and the
 * people moving ahead, never insults about who he is (the app's own rule:
 * strict, never humiliating). Written for this app; none of these is a quote
 * from anyone, so none carries an attribution.
 */

export type Tone = 'fresh' | 'strong' | 'steady' | 'slipping' | 'off';

export const TOUGH_LINES: Readonly<Record<Tone, readonly string[]>> = {
  fresh: [
    'New plan, clean slate. The first three days decide the habit; make every one of them full.',
    'Day one sets the tone for the whole switch. Do every block tonight, exactly as written.',
    'Nobody remembers the plan. They remember whether you followed it. Start tonight.',
  ],
  strong: [
    'You did what you said you would. Keep it boring and daily; this is exactly how switches happen.',
    'Days of planned work, done. The version of you in February is being built right now.',
    'This is the standard. Not mood, not motivation: you showed up and closed the plan.',
    'Most people only talk about switching. You are doing the work every evening. Protect the streak.',
    'Clean days stack. One more tonight and the gap to your target gets visibly smaller.',
    'Strong run. Do not celebrate by skipping; celebrate by doing it again tonight.',
    'You are well ahead of the version of you that started on 29 Nov. Stay there.',
    'Your interviewer will never see these evenings, but you will feel them in the room. Keep going.',
    'This is what winning looks like up close: boring, daily, done. Do it again tomorrow and it becomes who you are.',
    'Every box ticked tonight is a question you will answer calmly in an interview. Same again tomorrow.',
  ],
  steady: [
    'Half the plan done is half a switch. Close the other half tonight.',
    'Decent is not the target. The people who get the offer finished the whole list.',
    'You are moving, just not fast enough for 15 Jan. One more finished block tonight changes that.',
    'Good days and skipped blocks cancel out. Make tonight a full one.',
    'You know exactly which task you avoided. Start with that one.',
    'Close enough is how people stay in the same role for another year. Finish the set.',
    'The timetable is already written. Tonight, follow all of it, not the easy half.',
  ],
  slipping: [
    'Your batchmates are interviewing this month. You gave yesterday’s blocks away. Take tonight back.',
    'Tired is real. So is one more year in the same role because tired kept winning.',
    'Every skipped block is a question you will not be able to answer in an interview.',
    'Nobody is coming to rescue the 2027 version of you. Either you study tonight or you stay exactly here.',
    'The people you will compete with studied last night. That gap is yours to close, nobody else’s.',
    'You promised yourself a switch. Yesterday you broke that promise. Keep the next one.',
    'Sleeping through 5:30 PM felt good for an hour. Staying stuck feels bad for a year.',
    'Your friends are moving ahead while you plan to start tomorrow. Start tonight.',
    'You are doing just enough to feel busy and not enough to change anything. That is the most expensive kind of tired.',
    'Half-days do not get offers. The candidate who beats you finished the whole list.',
  ],
  off: [
    'This is what staying stuck looks like: same desk, same salary, same excuses, one more year.',
    'If tonight looks like yesterday, February looks exactly like November. Start the timer now.',
    'Nothing planned got done. The switch does not care how tired you were; it only counts what you did.',
    'Someone with your exact background is solving problems tonight. Next year they have the job you wanted.',
    'You wrote this plan yourself. Ignoring it is choosing to stay where you are.',
    'Excuses feel like rest. They are the reason nothing changes.',
    'Your switch date is fixed. Every empty evening makes it less likely, not later.',
    'Stop scrolling. Open the first task, timer on, twenty-five minutes. That is all tonight asks.',
    'Zero is not a bad day, it is a missing one. Every missing day moves you back in the queue for the job you want.',
    'The job, the phone and the excuses all got your time today. Your future got none.',
    'You told yourself you want to win. Today, you did not even play.',
  ],
};

/**
 * For a day with no finished day behind it (Day 1, or the first after a
 * restart) when block 1 has gone by empty: about today only, never about a
 * yesterday that is not on record.
 */
export const NO_HISTORY_LINES: readonly string[] = [
  'Block 1 went by with nothing ticked. The day is not over: open the next block on time.',
  'Nothing ticked yet today. One finished module before you sleep keeps this day honest.',
  'The first days set the habit. Take back the next block, not tomorrow.',
];
