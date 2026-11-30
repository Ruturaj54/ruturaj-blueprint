import { defaultState, isStaleEpoch, type AppState } from './schema';
import { freshForNewEpoch } from './restart';
import { parseState } from './parse';

/**
 * The localStorage half of src/lib/storage.ts, split out so each file stays
 * under the size rule. Only storage.ts imports this; components never do.
 */

export const LOCAL_KEY = 'ruturaj_blueprint_v2_state';

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'unauthorized' | 'misconfigured';

export function statusForFailure(status: number): SyncStatus {
  if (status === 503) return 'misconfigured';
  if (status === 401) return 'unauthorized';
  return 'offline';
}

export interface LocalRead {
  state: AppState;
  /** This browser had a copy: the app can render before the first pull. */
  hadLocal: boolean;
  /** The copy was from an older epoch and was restarted; write it back once. */
  resetOnLoad: boolean;
}

export function readLocal(): LocalRead {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return { state: defaultState(), hadLocal: false, resetOnLoad: false };
    const parsed = parseState(JSON.parse(raw));
    if (isStaleEpoch(parsed)) return { state: freshForNewEpoch(parsed), hadLocal: true, resetOnLoad: true };
    return { state: parsed, hadLocal: true, resetOnLoad: false };
  } catch {
    return { state: defaultState(), hadLocal: false, resetOnLoad: false };
  }
}

export function writeLocal(next: AppState): void {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(next));
  } catch {
    /* quota or private mode; remote sync is still attempted */
  }
}

/** True when the local copy is gone (false in a browser that blocks storage). */
export function clearLocal(): boolean {
  try {
    localStorage.removeItem(LOCAL_KEY);
    return true;
  } catch {
    return false;
  }
}
