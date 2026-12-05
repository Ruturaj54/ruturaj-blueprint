/**
 * The daily habits ticked on Fitness (the three-part daily stack and two food
 * habits), and the lab markers offered as suggestions. Generic labels only:
 * the repository is public, and anything personal, his supplement names
 * included, lives in the private synced store.
 */

export interface DailyHabit {
  id: string;
  label: string;
  /** Where it sits in the day, so the timetable and mail can point at it. */
  when: 'morning' | 'day' | 'night';
}

/** Small daily care, ticked on Today. Generic labels only. */
export const DAILY_HABITS: readonly DailyHabit[] = [
  { id: 'no-sugar', label: 'No added sugar today', when: 'day' },
  { id: 'kitchen-closed', label: 'Nothing eaten after dinner', when: 'night' },
];

/**
 * The daily stack (5 Dec 2026): on waking, after the run, at night with warm
 * milk. The labels are generic here; his own names are private settings
 * (stackMorning, stackAfterRun, stackNight) and replace them in the app, the
 * timetable and the notifications. The app records; it never sets a dose.
 */
export function stackHabits(names: { stackMorning: string; stackAfterRun: string; stackNight: string }): DailyHabit[] {
  return [
    { id: 'stack-am', label: names.stackMorning || 'Morning supplement', when: 'morning' },
    { id: 'stack-run', label: names.stackAfterRun || 'Protein shake after the run', when: 'morning' },
    { id: 'stack-pm', label: names.stackNight || 'Night supplement with warm milk', when: 'night' },
  ];
}

/** Lab markers offered as suggestions in the Labs form. Free text still works. */
export const COMMON_MARKERS: readonly string[] = [
  'Triglycerides',
  'HDL cholesterol',
  'LDL cholesterol',
  'Total cholesterol',
  'Vitamin B12',
  'Vitamin D (25-OH)',
  'HbA1c',
  'Fasting glucose',
];
