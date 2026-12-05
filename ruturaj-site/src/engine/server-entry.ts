/**
 * Everything the Netlify mail functions need from the engine, bundled by
 * scripts/gen-engine.mjs into netlify/functions/_shared/engine.mjs. One
 * source of truth: the mail and the app cannot disagree about today's plan.
 * Nothing imported here may touch the DOM, React or localStorage.
 */

export { parseState } from '@/lib/parse';
export { defaultState, DEFAULT_SETTINGS, DATA_EPOCH, SETTINGS_VERSION, PREP_WINDOW_DAYS, isStaleEpoch } from '@/lib/schema';
export { freshForNewEpoch, freshKeepingSettings, kickoffFor } from '@/lib/restart';
export {
  todayISO,
  istClock,
  istMinutes,
  addDays,
  daysBetween,
  configureMission,
  missionTotalDays,
  formatShort,
  formatLong,
  formatWeekday,
  weekdayOf,
  DAY_START_HOUR,
  TARGET_DATE,
} from '@/engine/dates';
export { programInfo } from '@/engine/program';
export { buildAmazonDay, dailyBudget, prepCapacity } from '@/engine/amazon-plan';
export { amazonSummary, amazonLoggedOn } from '@/engine/amazon-stats';
export { AMAZON_ITEMS, amazonItem, revisionsDue } from '@/engine/amazon';
export { AMAZON_DAYS, AMAZON_DAYOF, lcUrl } from '@/data/amazon';
export { buildSchedule, daySlots, studyCapacity, roleCapacity, trackRoles, dayTypeOf, dayTypeFor, scheduleSettingsFor, formatHM, formatClock, formatClockRange, weekdaySleepHours } from '@/engine/schedule';
export { sessionFor, exerciseSlotFor, setExerciseOverride, fitnessWeek, fitnessStreak } from '@/engine/fitness';
export { FAT_LOSS_NOTE } from '@/data/fitness';
export { activityFor, activityLine, activityWeek, walkStreak, hasActivity, setActivity } from '@/engine/activity';
export { lectureActive, lecturePlan, lectureMinutes, openApnaModules } from '@/engine/lecture';
export { dinnerFor, withDinner, DINNER_SLOT_IDS, PROTEIN_DINNERS } from '@/data/meals';
export { dressSlots } from '@/data/day-labels';
export { outingFor, PLACES } from '@/data/places';
export { quoteForDay, EVENING_LINES } from '@/data/quotes';
export { courseProgress, course1Goal, COURSE1_GOAL_DAYS } from '@/engine/courses';
export { buildPlan } from '@/engine/planner';
export { todayWork, amazonSlotItems, generalSlotItems, dayModeFor } from '@/engine/today-items';
export { startProgram } from '@/engine/program';
export { scheduleFor, slotsFor, usualSlotsFor } from '@/engine/day-plan';
export { focusQueue, focusElapsed, startFocus, pauseFocus, extendFocus, endFocus, completeFocusItem } from '@/engine/focus';
export { dayEditFor, applyDayEdit, boundaryOk, setBlockStart, setSkipped, moveItem, resetDay, setEveningShift, shiftFrom, setBusy, TOMORROW } from '@/engine/day-edit';
export { dayScore, plannedHits, dayExtras, executionStreak } from '@/engine/scoring';
export { buildPraise } from '@/engine/praise';
export { dsaTotals, dsaStreak } from '@/engine/dsa';
export { taskById } from '@/data/tasks';
export { FOUNDATION_SUBJECTS, coachFor } from '@/data/foundation';
export { DAY_TYPE_LABEL } from '@/data/routine';
export { realityCheck } from '@/engine/accountability';
export { nudgesDue } from '@/engine/nudges';
export { timeSplit } from '@/engine/time-split';
export { setMissed, missedIds, dayMisses } from '@/engine/missed';
export { extrasFor, tickExtra, roleMinutesOn, sheetMinutesOn, STORY_MINUTES } from '@/engine/extras';
export { DESIGN_TOPICS, designTopic } from '@/data/system-design';
export { switchPlan, switchPhases, switchLine, setSwitchStep, switchForecast, designForecast, storiesBefore, APPLY_DAYS } from '@/engine/switch-plan';
export { SHEET, sheetCandidates, sheetProgress, sheetCoreDate, sheetTopic, sheetPart } from '@/engine/dsa-sheet';
export { alarmTimesOn, weekendShift, dueAlarm, nextAlarm, upcomingAlarms, minutesUntil, alarmIn, handled, makePuzzle, wakeLine, bellLine, logWake, RING_WINDOW } from '@/engine/alarm';
export { pickVoice, voiceScore } from '@/engine/voice';
export { ONE_OFFS, pendingOneOffs, applyOneOffs } from '@/lib/one-off';
export { EPOCH_DAY1 } from '@/lib/schema';
