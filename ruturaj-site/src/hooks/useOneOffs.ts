import { useEffect } from 'react';
import { useUpdateState } from './useAppState';
import * as storage from '@/lib/storage';
import { todayISO } from '@/engine/dates';
import { applyOneOffs, pendingOneOffs } from '@/lib/one-off';

/** Once the app has its data, applies any one-off change for today (src/lib/one-off.ts). */
export function useOneOffs(ready: boolean): void {
  const update = useUpdateState();
  useEffect(() => {
    if (!ready) return;
    const pending = pendingOneOffs(storage.getState(), todayISO());
    if (pending.length) update((d) => applyOneOffs(d, pending));
  }, [ready, update]);
}
