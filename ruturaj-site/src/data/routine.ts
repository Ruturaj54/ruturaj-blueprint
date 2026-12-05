/**
 * The whole day, not just the study blocks.
 *
 * Ruturaj's weekday as he set it on 1 Dec 2026: up at 07:45, the run and
 * exercise 08:00 to 09:00, bath and breakfast, at the office by 10:15 and out
 * at 17:00. Then 17:30 to 19:30 the AI track, a 15-minute break, a second
 * Apna session until dinner at 20:30 (system design once Apna is done, as he
 * asked on 1 Dec 2026), 21:00 to 23:00 Java DSA and the DSA sheet,
 * the walk while he calls home, revise-and-plan, and lights out at midnight:
 * seven hours forty-five of sleep.
 *
 * Weekday times reference Settings, so changing a block moves the whole day.
 * A ref is "HH:MM", a Settings key, or a key with a minute offset ("walkEnd+30").
 * `when` hides an entry unless the condition (or every condition in a list)
 * holds for that day.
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

export type Condition = 'run' | 'rest' | 'evening' | 'noevening' | 'apna' | 'noapna' | 'block3' | 'noblock3' | 'freelance' | 'nofreelance' | 'kick-long' | 'kick-short' | 'kick-early' | 'kick-late' | 'stories' | 'nostories';

export interface RoutineEntry {
  id: string;
  start: string;
  end: string;
  label: string;
  kind: EntryKind;
  study?: StudyRole;
  note: string;
  /** Shown only when this holds; with a list, when every one holds. */
  when?: Condition | readonly Condition[];
  /** The label once surprise prep is complete and the general roadmap runs the day. */
  general?: string;
}

const PREP_NOTE = 'Timer on, phone in another room. Restate, brute force, improve, code, dry run, complexity. Log every outcome honestly.';
const WALK_NOTE = 'A brisk pace in the society. Call home while you walk; you come back lighter and the day settles.';

const WEEKDAY: RoutineEntry[] = [
  { id: 'wake', start: 'wakeTime', end: 'exerciseStart', label: 'Wake · water · morning supplement', kind: 'wake', note: 'A glass of water, the morning supplement, daylight before the phone. The kit is laid out from last night, so there is nothing to decide.' },
  { id: 'am-run', start: 'exerciseStart', end: 'exerciseEnd', label: 'Run + exercise · warm-up, run, core', kind: 'move', when: 'run', note: 'Today’s session is on the Fitness tab: the home warm-up, the run, then the strength and core sets. Log the km before your bath.' },
  { id: 'am-rest', start: 'exerciseStart', end: 'exerciseEnd', label: 'Rest morning · stretch', kind: 'routine', when: 'rest', note: 'Planned rest. Fifteen minutes of stretching and a slow walk; the night walk still stands.' },
  { id: 'am-easy', start: 'exerciseStart', end: 'exerciseEnd', label: 'Easy morning · stretch', kind: 'routine', when: 'evening', note: 'The run is after block 1 today. Ten minutes of stretching now, then an unhurried start.' },
  { id: 'ready', start: 'exerciseEnd', end: 'officeStart', label: 'Bath · breakfast + protein shake', kind: 'meal', note: 'The shake within half an hour of the run, then protein first: eggs, paneer, curd or a besan chilla before anything sweet. Out of the door by 10:00 AM.' },
  { id: 'office', start: 'officeStart', end: 'officeEnd', label: 'Office', kind: 'work', study: 'office', note: 'At your desk by 10:15 AM. The job comes first; the résumé lines come from here. Pack fruit or chana so the 4 pm craving already has an answer.' },
  { id: 'settle', start: 'officeEnd', end: 'studyBlock1Start', label: 'Head home · reset', kind: 'free', note: 'Out at 5:00 PM, the trip home, change, wash your face, something small to eat. The block starts at 5:30 PM sharp.' },
  { id: 'block1', start: 'studyBlock1Start', end: 'studyBlock1End', label: 'Surprise prep', general: 'AI track — revise, then the next module', kind: 'study', study: 'deep', note: PREP_NOTE },
  { id: 'eve-break', start: 'studyBlock1End', end: 'studyBlock1End+15', label: 'Break · water · on your feet', kind: 'free', when: 'noevening', note: 'Fifteen minutes away from the screen and off the phone. Refill the bottle, walk around the house, then sit down for the 7:45 PM session.' },
  { id: 'eve-ai', start: 'studyBlock1End+15', end: 'dinnerStart', label: 'Surprise prep — second set', general: 'AI track — Apna, second session', kind: 'study', study: 'course', when: ['apna', 'noevening'], note: 'The next Apna module, code typed in, a few lines of notes after. This slot turns into system design the day Apna is done.' },
  { id: 'eve-design', start: 'studyBlock1End+15', end: 'dinnerStart', label: 'System design — one topic', general: 'System design — one topic', kind: 'study', study: 'design', when: ['noapna', 'noevening'], note: 'One topic: watch or read it, then explain it out loud in your own words with a small diagram. Tick it only when you can do that without notes.' },
  { id: 'pm-run', start: 'studyBlock1End', end: 'dinnerStart', label: 'Evening run · warm-up, run, core', kind: 'move', when: 'evening', note: 'The morning run, moved here for today: same session from the Fitness tab, km logged when you are back. The 7:45 PM session picks up tomorrow.' },
  { id: 'dinner', start: 'dinnerStart', end: 'studyBlock2Start', label: 'Protein dinner', kind: 'meal', note: 'Tonight’s plate is on My Day. Protein first, vegetables next, roti or rice last. The kitchen closes after this.' },
  { id: 'block2', start: 'studyBlock2Start', end: 'studyBlock2End-45', label: 'Lecture block', general: 'Java DSA — Alpha lecture and its questions', kind: 'study', study: 'lecture', note: 'One Alpha part, notes open, code along. Pause the video and type it yourself; watching is not learning.' },
  { id: 'sheet', start: 'studyBlock2End-45', end: 'studyBlock2End', label: 'Surprise prep — one more set', general: 'DSA sheet — on your own', kind: 'study', study: 'sheet', note: 'Timer on and no hints for the first 25 minutes. Then log how it went: on your own, with a hint, or from the solution. Misses come back as cold re-solves.' },
  { id: 'walk', start: 'studyBlock2End', end: 'walkEnd', label: 'Walk · call home', kind: 'walk', note: WALK_NOTE },
  { id: 'block3', start: 'walkEnd', end: 'studyBlock3End', label: 'Night supplement + warm milk · revise · plan', kind: 'study', study: 'review', when: 'block3', note: 'Warm milk with the night supplement. Five minutes on what you learned today, five on the mistakes notebook, then log today, write tomorrow’s line, lay out the running kit and arm the alarm.' },
  { id: 'sleep', start: 'studyBlock3End', end: 'wakeTime', label: 'Sleep · lights out', kind: 'sleep', when: 'block3', note: 'Screens off, phone across the room. Seven hours forty-five: the 8:00 AM run and the 5:30 PM block both run on it.' },
  { id: 'sleep-early', start: 'walkEnd', end: 'wakeTime', label: 'Sleep', kind: 'sleep', when: 'noblock3', note: 'Screens off. A longer night tonight is tomorrow’s better run.' },
];

const SATURDAY: RoutineEntry[] = [
  { id: 'sat-wake', start: 'weekendWakeTime', end: 'weekendWakeTime+15', label: 'Wake slow · water · morning supplement', kind: 'wake', note: 'No alarm panic. Water and the morning supplement, then shoes.' },
  { id: 'sat-move', start: 'weekendWakeTime+15', end: 'weekendWakeTime+75', label: 'Longer easy run', kind: 'move', note: 'Slower and longer than a weekday, at a pace where you could still talk.' },
  { id: 'sat-breakfast', start: 'weekendWakeTime+75', end: 'weekendWakeTime+120', label: 'Shower · breakfast + protein shake', kind: 'meal', note: 'The shake after the long run, then a proper meal before the long block.' },
  { id: 'sat-a', start: 'weekendWakeTime+120', end: 'weekendWakeTime+300', label: 'Surprise prep — the week’s hardest set', general: 'AI track — the long block', kind: 'study', study: 'deep', note: 'Three uninterrupted hours, the longest block of your week. Mocks and asked problems go here.' },
  { id: 'sat-lunch', start: 'weekendWakeTime+300', end: 'weekendWakeTime+390', label: 'Lunch · rest', kind: 'meal', note: 'Eat, walk ten minutes, lie down for twenty if you need it.' },
  { id: 'sat-design', start: 'weekendWakeTime+390', end: 'weekendWakeTime+510', label: 'System design — one idea, one design', general: 'System design — one idea, one design', kind: 'study', study: 'design', note: 'Learn the concept first, then design a system with it on paper, out loud: requirements, numbers, API, data model, diagram, one deep dive. The topics are in Surprise Prep, System design.' },
  { id: 'sat-freelance', start: 'weekendWakeTime+510', end: 'weekendWakeTime+630', label: 'Startup & freelance', kind: 'work', when: 'freelance', note: 'The week’s biggest startup block. Ship one thing a user or client can see.' },
  { id: 'sat-free', start: 'weekendWakeTime+630', end: '20:30', label: 'Your time · friends', kind: 'free', when: 'freelance', note: 'Fully earned. No laptop.' },
  { id: 'sat-free', start: 'weekendWakeTime+510', end: '20:30', label: 'Your time · friends', kind: 'free', when: 'nofreelance', note: 'Fully earned. No laptop.' },
  { id: 'sat-dinner', start: '20:30', end: '21:15', label: 'Protein dinner', kind: 'meal', note: 'Dinner out with friends works: paneer or egg dishes, grilled over fried, no dessert, no cold drinks. Home by 9:15 PM for the Alpha part.' },
  { id: 'sat-c', start: '21:15', end: '22:15', label: 'Light block — revision', general: 'Java DSA — Alpha part', kind: 'study', study: 'light', note: 'Re-solves, an LP story said out loud, the mistakes notebook.' },
  { id: 'sat-walk', start: '22:15', end: '23:15', label: 'Evening walk · call home', kind: 'walk', note: WALK_NOTE },
  { id: 'sat-plan', start: '23:15', end: 'weekendSleepTime', label: 'Night supplement + warm milk · plan Sunday', kind: 'routine', note: 'Warm milk with the night supplement, today’s numbers in, tomorrow in one line, screens off.' },
  { id: 'sat-sleep', start: 'weekendSleepTime', end: 'weekendWakeTime', label: 'Sleep', kind: 'sleep', note: 'A full night.' },
];

const SUNDAY: RoutineEntry[] = [
  { id: 'sun-wake', start: 'weekendWakeTime', end: 'weekendWakeTime+15', label: 'Wake slow · water · morning supplement', kind: 'wake', note: 'Another full night behind you. Water and the morning supplement first.' },
  { id: 'sun-move', start: 'weekendWakeTime+15', end: 'weekendWakeTime+60', label: 'Recovery walk + stretch', kind: 'move', note: 'Legs rest today. A brisk walk and twenty minutes of stretching keep the habit without the load.' },
  { id: 'sun-breakfast', start: 'weekendWakeTime+60', end: 'weekendWakeTime+120', label: 'Shower · breakfast + protein shake', kind: 'meal', note: 'Unhurried. The shake goes with breakfast on a rest day too.' },
  { id: 'sun-a', start: 'weekendWakeTime+120', end: 'weekendWakeTime+300', label: 'Surprise prep — clear the carry-over', general: 'AI track — clear the carry-over', kind: 'study', study: 'deep', note: 'Anything still open from the week goes first, so Monday starts clean.' },
  { id: 'sun-lunch', start: 'weekendWakeTime+300', end: 'weekendWakeTime+390', label: 'Lunch · rest', kind: 'meal', note: 'Home food if you can. Cook extra for Monday.' },
  { id: 'sun-mock', start: 'weekendWakeTime+390', end: 'weekendWakeTime+450', label: 'Mock or timed set', general: 'Java DSA — Alpha part', kind: 'study', study: 'dsa', note: 'One Alpha part with its questions, typed, not watched.' },
  { id: 'sun-sheet', start: 'weekendWakeTime+450', end: 'weekendWakeTime+510', label: 'DSA sheet — against the clock', general: 'DSA sheet — against the clock', kind: 'study', study: 'sheet', note: 'Two problems under time, out loud, no hints. Log the solve times and how each one went.' },
  // 5 Dec 2026: an hour of the Sunday startup block became time for himself and friends; study is untouched.
  { id: 'sun-freelance', start: 'weekendWakeTime+510', end: 'weekendWakeTime+570', label: 'Startup & freelance', kind: 'work', when: 'freelance', note: 'One focused hour: close the week’s startup and client loose ends so Monday evening is free.' },
  { id: 'sun-free', start: 'weekendWakeTime+570', end: '19:30', label: 'Your time · friends', kind: 'free', when: 'freelance', note: 'Back by 7:30 PM so Sunday night resets the week.' },
  { id: 'sun-free', start: 'weekendWakeTime+510', end: '19:30', label: 'Your time · friends', kind: 'free', when: 'nofreelance', note: 'Back by 7:30 PM so Sunday night resets the week.' },
  { id: 'sun-dinner', start: '19:30', end: '20:15', label: 'Protein dinner', kind: 'meal', note: 'Light and early.' },
  { id: 'sun-review', start: '20:15', end: '21:00', label: 'Weekly review · plan the week', kind: 'study', study: 'review', note: 'Progress tab. Name one thing that slipped and the one change that fixes it.' },
  { id: 'sun-lecture', start: '21:00', end: '22:00', label: 'Lecture block', general: 'AI track — lecture block', kind: 'study', study: 'lecture', when: 'nostories', note: 'A shorter lecture to end the week warm.' },
  { id: 'sun-stories', start: '21:00', end: '22:00', label: 'Stories — two STAR stories, out loud', general: 'Stories — two STAR stories, out loud', kind: 'study', study: 'stories', when: 'stories', note: 'Two questions: Situation, Task, Action, Result, one number each. Then say each in under two minutes, out loud, recorded once.' },
  { id: 'sun-walk', start: '22:00', end: '23:00', label: 'Evening walk · call home', kind: 'walk', note: WALK_NOTE },
  { id: 'sun-prep', start: '23:00', end: 'weekendSleepTime', label: 'Night supplement + warm milk · prep Monday', kind: 'routine', note: 'Warm milk with the night supplement; bag, clothes, office snacks; today’s numbers in; Monday in one line; arm the alarm.' },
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
  { id: 'k-dinner', start: 'dinnerStart', end: 'studyBlock2Start', label: 'Protein dinner', kind: 'meal', when: 'kick-early', note: 'Tonight’s plate is on My Day. The kitchen closes after this.' },
  { id: 'k-night', start: 'studyBlock2Start', end: 'studyBlock2End', label: 'Java DSA — Alpha, lecture 1', kind: 'study', study: 'lecture', when: 'kick-early', note: 'Set up Java, then the first Alpha parts and their questions. Type every line.' },
  { id: 'k-walk', start: 'studyBlock2End', end: 'walkEnd', label: 'Evening walk · call home', kind: 'walk', when: 'kick-early', note: WALK_NOTE },
  { id: 'k-plan', start: 'walkEnd', end: 'studyBlock3End', label: 'Night supplement + warm milk · revise · plan', kind: 'study', study: 'review', when: 'kick-early', note: 'Warm milk with the night supplement, one page of what you learned today from memory, tomorrow in one line, shoes by the door.' },
  // After dinner, back from a late run (5 Dec 2026): one lecture, the night routine, sleep on time.
  { id: 'k-late', start: 'kickoffFrom', end: 'kickoffFrom+90', label: 'Day 1 lecture — revise 10 minutes, then the next module', kind: 'study', study: 'deep', when: 'kick-late', note: 'Ten minutes writing what you remember from your last module, then the next one, code typed in. One module tonight is a real Day 1.' },
  { id: 'k-late-plan', start: 'kickoffFrom+90', end: 'studyBlock3End', label: 'Night supplement + warm milk · revise · plan', kind: 'study', study: 'review', when: 'kick-late', note: 'Warm milk with the night supplement, then three lines on tonight’s module and tomorrow in one line. Arm the alarm before you put the phone down.' },
  { id: 'k-sleep', start: 'studyBlock3End', end: 'kickoffNextWake', label: 'Sleep', kind: 'sleep', note: 'Screens off. Tomorrow starts with water, the morning supplement and the run.' },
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
