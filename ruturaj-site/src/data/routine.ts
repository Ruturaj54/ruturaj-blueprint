/**
 * The whole day, not just the study blocks.
 *
 * Ruturaj's weekday as he described it on 30 Nov 2026: up at 09:00 with a home
 * workout, the office until 17:00, then three study blocks around a run at
 * 19:30, a protein dinner and a walk while he calls home: 17:30 to 19:30 the
 * AI track, 21:15 to 23:15 Java DSA and the DSA sheet, midnight to 02:00 the
 * AI track again, system design, and revise-and-plan. Seven hours of sleep.
 *
 * Weekday times reference Settings, so changing a block moves the whole day.
 * A ref is "HH:MM", a Settings key, or a key with a minute offset ("walkEnd+30").
 * `when` hides an entry unless the condition holds for that day.
 */

export type DayType = 'weekday' | 'saturday' | 'sunday' | 'kickoff';

export type EntryKind = 'wake' | 'workout' | 'move' | 'meal' | 'work' | 'study' | 'walk' | 'free' | 'routine' | 'sleep';

/**
 * What a study block is for; the scheduler places work by role. `lecture` is
 * the after-dinner block (Java DSA; Apna College during surprise prep);
 * `sheet` holds the day's DSA sheet problems, `design` system design topics,
 * `stories` STAR stories; `review` holds no items (weekly review,
 * revise-and-plan).
 */
export type StudyRole = 'office' | 'course' | 'deep' | 'dsa' | 'light' | 'lecture' | 'review' | 'design' | 'stories' | 'sheet';

export type Condition = 'run' | 'rest' | 'block3' | 'noblock3' | 'freelance' | 'nofreelance' | 'kick-long' | 'kick-short' | 'stories' | 'nostories' | 'apna' | 'noapna';

export interface RoutineEntry {
  id: string;
  start: string;
  end: string;
  label: string;
  kind: EntryKind;
  study?: StudyRole;
  note: string;
  when?: Condition;
  /** The label once surprise prep is complete and the general roadmap runs the day. */
  general?: string;
}

const PREP_NOTE = 'Timer on, phone in another room. Restate, brute force, improve, code, dry run, complexity. Log every outcome honestly.';
const WALK_NOTE = 'A brisk pace in the society. Call home while you walk; you come back lighter and the day settles.';

const WEEKDAY: RoutineEntry[] = [
  { id: 'wake', start: 'wakeTime', end: 'exerciseStart', label: 'Wake · water · window open', kind: 'wake', note: 'A glass of water and daylight before the phone. The mat is already out.' },
  { id: 'am-workout', start: 'exerciseStart', end: 'exerciseEnd', label: 'Home workout · strength and core', kind: 'workout', note: 'Thirty minutes on the mat, no equipment: squats, push-ups, lunges, glute bridges, plank, then the core set. Start easy and add a round each week.' },
  { id: 'ready', start: 'exerciseEnd', end: 'officeStart', label: 'Shower · protein breakfast · get ready', kind: 'meal', note: 'Protein first: eggs, paneer, curd or a besan chilla before anything sweet.' },
  { id: 'office', start: 'officeStart', end: 'officeEnd', label: 'Office', kind: 'work', study: 'office', note: 'The job comes first; the résumé lines come from here. Pack fruit or chana so the 4 pm craving already has an answer.' },
  { id: 'settle', start: 'officeEnd', end: 'studyBlock1Start', label: 'Head home · reset', kind: 'free', note: 'The trip home, change, wash your face, something small to eat. The block starts at 17:30 sharp.' },
  { id: 'block1', start: 'studyBlock1Start', end: 'studyBlock1End', label: 'Surprise prep', general: 'AI track — revise, then the next module', kind: 'study', study: 'deep', note: PREP_NOTE },
  { id: 'pm-run', start: 'studyBlock1End', end: 'dinnerStart', label: 'Run · warm-up, run, core', kind: 'move', when: 'run', note: 'Ten minutes of warm-up, an easy run, then the core set. The session is on the Fitness tab; log the km when you are back.' },
  { id: 'pm-rest', start: 'studyBlock1End', end: 'dinnerStart', label: 'Rest evening · stretch', kind: 'routine', when: 'rest', note: 'Planned rest. Fifteen minutes of stretching, then a slow walk; the night walk still stands.' },
  { id: 'dinner', start: 'dinnerStart', end: 'studyBlock2Start', label: 'Protein dinner', kind: 'meal', note: 'Tonight’s plate is on My Day. Protein first, vegetables next, roti or rice last, then ten easy minutes on your feet. The kitchen closes after this.' },
  { id: 'block2', start: 'studyBlock2Start', end: 'studyBlock2End-45', label: 'Lecture block', general: 'Java DSA — Alpha lecture and its questions', kind: 'study', study: 'lecture', note: 'One Alpha part, notes open, code along. Pause the video and type it yourself; watching is not learning.' },
  { id: 'sheet', start: 'studyBlock2End-45', end: 'studyBlock2End', label: 'Surprise prep — one more set', general: 'DSA sheet — on your own', kind: 'study', study: 'sheet', note: 'Timer on and no hints for the first 25 minutes. Then log how it went: on your own, with a hint, or from the solution. Misses come back as cold re-solves.' },
  { id: 'walk', start: 'studyBlock2End', end: 'walkEnd', label: 'Walk · call home', kind: 'walk', note: WALK_NOTE },
  { id: 'night-ai', start: 'walkEnd', end: 'walkEnd+60', label: 'Surprise prep — second set', general: 'AI track — second session', kind: 'study', study: 'course', when: 'apna', note: 'The next module with the code typed in. Late and quiet: one module, finished, beats two half-watched.' },
  { id: 'night-dsa', start: 'walkEnd', end: 'walkEnd+60', label: 'Surprise prep — second set', general: 'DSA — second session', kind: 'study', study: 'dsa', when: 'noapna', note: 'Apna is done, so this hour is DSA: the next Alpha part while Alpha runs, the DSA sheet once it is done.' },
  { id: 'night-design', start: 'walkEnd+60', end: 'studyBlock3End-15', label: 'System design — one topic', general: 'System design — one topic', kind: 'study', study: 'design', when: 'block3', note: 'One topic: watch or read it, then explain it out loud in your own words with a small diagram. Tick it only when you can do that without notes.' },
  { id: 'block3', start: 'studyBlock3End-15', end: 'studyBlock3End', label: 'Revise today · plan tomorrow', kind: 'study', study: 'review', when: 'block3', note: 'Five minutes on what you learned today, five on the mistakes notebook, then log today and write tomorrow’s plan in one line.' },
  { id: 'sleep', start: 'studyBlock3End', end: 'wakeTime', label: 'Sleep · lights out by 02:00', kind: 'sleep', when: 'block3', note: 'Screens off, phone across the room. Seven hours is the floor that keeps 17:30 sharp tomorrow.' },
  { id: 'sleep-early', start: 'walkEnd', end: 'wakeTime', label: 'Sleep', kind: 'sleep', when: 'noblock3', note: 'Screens off. A longer night tonight is tomorrow’s better block.' },
];

const SATURDAY: RoutineEntry[] = [
  { id: 'sat-wake', start: 'weekendWakeTime', end: 'weekendWakeTime+15', label: 'Wake slow · water', kind: 'wake', note: 'No alarm panic. Water, then shoes.' },
  { id: 'sat-move', start: 'weekendWakeTime+15', end: 'weekendWakeTime+75', label: 'Longer easy run', kind: 'move', note: 'Slower and longer than a weekday, at a pace where you could still talk.' },
  { id: 'sat-breakfast', start: 'weekendWakeTime+75', end: 'weekendWakeTime+120', label: 'Shower · protein breakfast', kind: 'meal', note: 'A proper meal before the long block.' },
  { id: 'sat-a', start: 'weekendWakeTime+120', end: 'weekendWakeTime+300', label: 'Surprise prep — the week’s hardest set', general: 'AI track — the long block', kind: 'study', study: 'deep', note: 'Three uninterrupted hours, the longest block of your week. Mocks and asked problems go here.' },
  { id: 'sat-lunch', start: 'weekendWakeTime+300', end: 'weekendWakeTime+390', label: 'Lunch · rest', kind: 'meal', note: 'Eat, walk ten minutes, lie down for twenty if you need it.' },
  { id: 'sat-design', start: 'weekendWakeTime+390', end: 'weekendWakeTime+510', label: 'System design — one idea, one design', general: 'System design — one idea, one design', kind: 'study', study: 'design', note: 'Learn the concept first, then design a system with it on paper, out loud: requirements, numbers, API, data model, diagram, one deep dive. The topics are in Surprise Prep, System design.' },
  { id: 'sat-freelance', start: 'weekendWakeTime+510', end: 'weekendWakeTime+630', label: 'Startup & freelance', kind: 'work', when: 'freelance', note: 'The week’s biggest startup block. Ship one thing a user or client can see.' },
  { id: 'sat-free', start: 'weekendWakeTime+630', end: '20:30', label: 'Free evening — family, friends, rest', kind: 'free', when: 'freelance', note: 'Fully earned. No laptop.' },
  { id: 'sat-free', start: 'weekendWakeTime+510', end: '20:30', label: 'Free evening — family, friends, rest', kind: 'free', when: 'nofreelance', note: 'Fully earned. No laptop.' },
  { id: 'sat-dinner', start: '20:30', end: '21:15', label: 'Protein dinner', kind: 'meal', note: 'Eating out is fine: paneer or egg dishes, grilled over fried, no dessert, no cold drinks.' },
  { id: 'sat-c', start: '21:15', end: '22:15', label: 'Light block — revision', general: 'Java DSA — Alpha part', kind: 'study', study: 'light', note: 'Re-solves, an LP story said out loud, the mistakes notebook.' },
  { id: 'sat-walk', start: '22:15', end: '23:15', label: 'Evening walk · call home', kind: 'walk', note: WALK_NOTE },
  { id: 'sat-plan', start: '23:15', end: 'weekendSleepTime', label: 'Log today · plan Sunday', kind: 'routine', note: 'Today’s numbers in, tomorrow in one line, screens off.' },
  { id: 'sat-sleep', start: 'weekendSleepTime', end: 'weekendWakeTime', label: 'Sleep', kind: 'sleep', note: 'A full night.' },
];

const SUNDAY: RoutineEntry[] = [
  { id: 'sun-wake', start: 'weekendWakeTime', end: 'weekendWakeTime+15', label: 'Wake slow · water', kind: 'wake', note: 'Another full night behind you.' },
  { id: 'sun-move', start: 'weekendWakeTime+15', end: 'weekendWakeTime+60', label: 'Recovery walk + stretch', kind: 'move', note: 'Legs rest today. A brisk walk and twenty minutes of stretching keep the habit without the load.' },
  { id: 'sun-breakfast', start: 'weekendWakeTime+60', end: 'weekendWakeTime+120', label: 'Shower · breakfast', kind: 'meal', note: 'Unhurried.' },
  { id: 'sun-a', start: 'weekendWakeTime+120', end: 'weekendWakeTime+300', label: 'Surprise prep — clear the carry-over', general: 'AI track — clear the carry-over', kind: 'study', study: 'deep', note: 'Anything still open from the week goes first, so Monday starts clean.' },
  { id: 'sun-lunch', start: 'weekendWakeTime+300', end: 'weekendWakeTime+390', label: 'Lunch · rest', kind: 'meal', note: 'Home food if you can. Cook extra for Monday.' },
  { id: 'sun-mock', start: 'weekendWakeTime+390', end: 'weekendWakeTime+450', label: 'Mock or timed set', general: 'Java DSA — Alpha part', kind: 'study', study: 'dsa', note: 'One Alpha part with its questions, typed, not watched.' },
  { id: 'sun-sheet', start: 'weekendWakeTime+450', end: 'weekendWakeTime+510', label: 'DSA sheet — against the clock', general: 'DSA sheet — against the clock', kind: 'study', study: 'sheet', note: 'Two problems under time, out loud, no hints. Log the solve times and how each one went.' },
  { id: 'sun-freelance', start: 'weekendWakeTime+510', end: 'weekendWakeTime+630', label: 'Startup & freelance', kind: 'work', when: 'freelance', note: 'Close the week’s startup and client loose ends so Monday evening is free for prep.' },
  { id: 'sun-free', start: 'weekendWakeTime+630', end: '19:30', label: 'Free time', kind: 'free', when: 'freelance', note: 'Back by 19:30 so Sunday night resets the week.' },
  { id: 'sun-free', start: 'weekendWakeTime+510', end: '19:30', label: 'Free time', kind: 'free', when: 'nofreelance', note: 'Back by 19:30 so Sunday night resets the week.' },
  { id: 'sun-dinner', start: '19:30', end: '20:15', label: 'Protein dinner', kind: 'meal', note: 'Light and early.' },
  { id: 'sun-review', start: '20:15', end: '21:00', label: 'Weekly review · plan the week', kind: 'study', study: 'review', note: 'Progress tab. Name one thing that slipped and the one change that fixes it.' },
  { id: 'sun-lecture', start: '21:00', end: '22:00', label: 'Lecture block', general: 'AI track — lecture block', kind: 'study', study: 'lecture', when: 'nostories', note: 'A shorter lecture to end the week warm.' },
  { id: 'sun-stories', start: '21:00', end: '22:00', label: 'Stories — two STAR stories, out loud', general: 'Stories — two STAR stories, out loud', kind: 'study', study: 'stories', when: 'stories', note: 'Two questions: Situation, Task, Action, Result, one number each. Then say each in under two minutes, out loud, recorded once.' },
  { id: 'sun-walk', start: '22:00', end: '23:00', label: 'Evening walk · call home', kind: 'walk', note: WALK_NOTE },
  { id: 'sun-prep', start: '23:00', end: 'weekendSleepTime', label: 'Prep Monday · log today', kind: 'routine', note: 'Bag, clothes, office snacks; today’s numbers in; Monday in one line.' },
  { id: 'sun-sleep', start: 'weekendSleepTime', end: 'wakeTime', label: 'Sleep — Monday starts at wake-up', kind: 'sleep', note: 'Screens off.' },
];

/**
 * A restart made in the afternoon (program.kickoff): the rest of that day as
 * study from the minute he started. Two AI blocks before dinner when there is
 * room for both, otherwise one; dinner, the Java DSA lecture block, the walk,
 * revise-and-plan and sleep come from his weekday settings, so the next
 * morning's run keeps its hours.
 */
const KICKOFF: RoutineEntry[] = [
  { id: 'k-a', start: 'kickoffFrom', end: 'kickoffFrom+120', label: 'Block 1 — AI track, revise then new', kind: 'study', study: 'deep', when: 'kick-long', note: 'First 20–30 minutes: write what you remember from your last modules, then check. Then the next module, typed, not watched.' },
  { id: 'k-break', start: 'kickoffFrom+120', end: 'kickoffFrom+150', label: 'Break · water · 10-minute walk', kind: 'free', when: 'kick-long', note: 'Away from the screen. Not the phone.' },
  { id: 'k-b', start: 'kickoffFrom+150', end: 'dinnerStart', label: 'Block 2 — AI track, next module', kind: 'study', study: 'deep', when: 'kick-long', note: 'Finish the module and push the notebook before dinner.' },
  { id: 'k-one', start: 'kickoffFrom', end: 'dinnerStart', label: 'Study block — AI track, revise then new', kind: 'study', study: 'deep', when: 'kick-short', note: 'Recall first, then the next module.' },
  { id: 'k-dinner', start: 'dinnerStart', end: 'studyBlock2Start', label: 'Protein dinner', kind: 'meal', note: 'Tonight’s plate is on My Day. The kitchen closes after this.' },
  { id: 'k-night', start: 'studyBlock2Start', end: 'studyBlock2End', label: 'Java DSA — Alpha, lecture 1', kind: 'study', study: 'lecture', note: 'Set up Java, then the first Alpha parts and their questions. Type every line.' },
  { id: 'k-walk', start: 'studyBlock2End', end: 'walkEnd', label: 'Evening walk · call home', kind: 'walk', note: WALK_NOTE },
  { id: 'k-plan', start: 'walkEnd', end: 'walkEnd+30', label: 'Revise today · plan tomorrow · lay out running kit', kind: 'study', study: 'review', note: 'One page of what you learned today from memory, tomorrow in one line, shoes by the door.' },
  { id: 'k-sleep', start: 'walkEnd+30', end: 'wakeTime', label: 'Sleep', kind: 'sleep', note: 'Tomorrow starts with the home workout.' },
];

export const ROUTINES: Record<DayType, readonly RoutineEntry[]> = {
  weekday: WEEKDAY,
  saturday: SATURDAY,
  sunday: SUNDAY,
  kickoff: KICKOFF,
};

export const DAY_TYPE_LABEL: Record<DayType, string> = {
  weekday: 'Weekday',
  saturday: 'Saturday',
  sunday: 'Sunday',
  kickoff: 'Restart day',
};
