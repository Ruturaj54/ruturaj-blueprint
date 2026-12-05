/**
 * Weekend places near Baner and Pashan, for the time that is his and the time
 * with friends (he asked on 5 Dec 2026 for temples, nature and somewhere to go
 * every Saturday and Sunday, without touching study). Well-known public places
 * only; distances and times are rough road estimates from Baner, our own
 * inference: check the map before you go.
 */

import { daysBetween } from '@/engine/dates';

export type PlaceKind = 'hill' | 'nature' | 'temple' | 'hangout' | 'ride';

export interface Place {
  id: string;
  name: string;
  kind: PlaceKind;
  /** Rough distance from Baner, km (our estimate). */
  km: number;
  /** When it works best. */
  best: string;
  note: string;
}

export const PLACES: readonly Place[] = [
  { id: 'baner-hill', name: 'Baner Hill', kind: 'hill', km: 2, best: 'Sunrise or the last hour of light', note: 'A short climb with the whole city below; the small Tukai Mata temple sits up top. Good for the Saturday run or a quiet hour alone.' },
  { id: 'pashan-lake', name: 'Pashan Lake', kind: 'nature', km: 4, best: 'Early morning', note: 'Water, trees and birds a few minutes from home. Walk the edge slowly, phone in the pocket.' },
  { id: 'someshwar', name: 'Someshwar Temple, Pashan', kind: 'temple', km: 4, best: 'Morning or after sunset', note: 'An old Shiva temple by the Ram river. Ten quiet minutes here resets the week.' },
  { id: 'sppu', name: 'Pune University campus', kind: 'nature', km: 5, best: 'Morning walk', note: 'Old trees and the heritage main building; one of the greenest walks in the city.' },
  { id: 'chaturshringi', name: 'Chaturshringi Temple', kind: 'temple', km: 6, best: 'Morning or evening aarti', note: 'The hill temple on Senapati Bapat Road; the steps up count as the day’s walk.' },
  { id: 'vetal-tekdi', name: 'Vetal Tekdi', kind: 'hill', km: 7, best: 'Sunrise or late afternoon', note: 'The biggest hill forest inside the city. An hour of trails, better with a friend.' },
  { id: 'balewadi-high-street', name: 'Balewadi High Street', kind: 'hangout', km: 3, best: 'Evening with friends', note: 'Cafés and restaurants in one strip. Pick paneer or egg dishes, skip the dessert and the cold drinks.' },
  { id: 'iti-road', name: 'ITI Road, Aundh', kind: 'hangout', km: 5, best: 'Evening with friends', note: 'A street of cafés and food stalls. Walk it end to end and eat one proper meal, not five snacks.' },
  { id: 'westend', name: 'Westend Mall, Aundh', kind: 'hangout', km: 5, best: 'Evening with friends', note: 'A film or a walk around with friends. Eat before or after at a place with a real protein dish.' },
  { id: 'khadakwasla', name: 'Khadakwasla Dam', kind: 'ride', km: 22, best: 'Late afternoon to sunset', note: 'An easy ride to the water. Bhutta and tea by the dam with friends; back before dark.' },
  { id: 'sinhagad', name: 'Sinhagad Fort', kind: 'ride', km: 32, best: 'Leave by 6 AM', note: 'A proper trek with friends for a holiday morning; back by noon and the afternoon block still holds.' },
  { id: 'mulshi', name: 'Mulshi lake', kind: 'ride', km: 38, best: 'A holiday morning', note: 'Through Pirangut to the lake; quiet roads and wide views. Plan it as the whole morning of a holiday.' },
];

/** Close and quiet, for the morning run or walk that is his alone. */
const SOLO: readonly string[] = ['baner-hill', 'pashan-lake', 'sppu', 'someshwar', 'vetal-tekdi', 'chaturshringi'];
/** The weekend friends slot falls after dark in winter, so the usual pick is close and lit. */
const EVENING: readonly string[] = ['balewadi-high-street', 'iti-road', 'westend'];
/** Only a slot of three hours or more (a Saturday without freelance) gets a ride. */
const LONG: readonly string[] = ['khadakwasla', 'vetal-tekdi'];
/** Too long for any weekend slot: for a holiday morning. */
export const HOLIDAY_PLANS: readonly string[] = ['sinhagad', 'mulshi'];
export const LONG_SLOT_MINUTES = 180;

export const placeById = (id: string): Place => PLACES.find((p) => p.id === id) as Place;
const pick = (list: readonly string[], n: number): Place => placeById(list[n % list.length] as string);

/** Weeks since a fixed Monday: the same weekend always suggests the same places. */
function weekIndex(date: string): number {
  return Math.max(0, Math.floor(daysBetween('2026-11-30', date) / 7));
}

export interface WeekendOuting {
  /** Your own time on Saturday: the long run somewhere green. */
  saturdaySolo: Place;
  /** Your own time on Sunday: the recovery walk, a different spot. */
  solo: Place;
  /** Time with friends in the usual evening slot. */
  friends: Place;
  /** Time with friends when the slot is three hours or more. */
  longFriends: Place;
}

/** This weekend's suggestions, rotating so every weekend is somewhere new. */
export function outingFor(date: string): WeekendOuting {
  const w = weekIndex(date);
  return { saturdaySolo: pick(SOLO, w * 2), solo: pick(SOLO, w * 2 + 1), friends: pick(EVENING, w), longFriends: pick(LONG, w) };
}

export const PLACE_KIND_LABEL: Record<PlaceKind, string> = {
  hill: 'Hill',
  nature: 'Nature',
  temple: 'Temple',
  hangout: 'With friends',
  ride: 'Ride',
};
