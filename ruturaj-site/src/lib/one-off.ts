import type { AppState } from './schema';

/**
 * Changes he asked for on a particular day, applied to his synced data the
 * first time the app opens on or before that day, and only once: each id is
 * recorded in `state.applied`, so if he undoes one in the app it stays
 * undone. A day that has passed is never touched.
 */
export interface OneOff {
  id: string;
  date: string;
  apply: (draft: AppState) => void;
}

export const ONE_OFFS: readonly OneOff[] = [
  {
    // Thu 3 Dec 2026, Day 1: the alarm was too soft to wake him, so no run this
    // morning; a company dinner from 7 PM, back by 9 PM for block 2 and the walk.
    id: '2026-12-03-company-dinner',
    date: '2026-12-03',
    apply: (d) => {
      d.exerciseOverrides['2026-12-03'] = 'rest';
      d.dayEdits['2026-12-03'] = { ...(d.dayEdits['2026-12-03'] ?? {}), busy: { start: '19:00', end: '21:00', label: 'Company dinner' } };
    },
  },
];

/** The one-offs still to apply on `today`. */
export function pendingOneOffs(state: AppState, today: string, list: readonly OneOff[] = ONE_OFFS): OneOff[] {
  return list.filter((o) => !state.applied.includes(o.id) && today <= o.date);
}

/** Applies them and records each, inside one storage update. */
export function applyOneOffs(draft: AppState, pending: readonly OneOff[]): void {
  for (const o of pending) {
    // Replayed onto a newer server copy, another device may have applied it already.
    if (draft.applied.includes(o.id)) continue;
    o.apply(draft);
    draft.applied.push(o.id);
  }
}
