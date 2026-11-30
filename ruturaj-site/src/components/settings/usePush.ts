import { useCallback, useEffect, useState } from 'react';
import { pushState, enablePush, disablePush, testPush, type PushState } from '@/lib/push';

/** The device's notification state and the three actions, with a busy flag and a plain error. */
export function usePush() {
  const [state, setState] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const refresh = useCallback(() => {
    void pushState().then(setState).catch(() => setState('unsupported'));
  }, []);
  useEffect(refresh, [refresh]);

  const run = (fn: () => Promise<string | void>) => async () => {
    setBusy(true);
    setMessage(null);
    try {
      const note = await fn();
      if (note) setMessage(note);
    } catch (err) {
      const why = err instanceof Error ? err.message : String(err);
      setMessage(
        why === 'denied'
          ? 'Blocked. Allow notifications for this app in your phone settings, then try again.'
          : why === 'dismissed'
            ? 'No answer to the permission prompt. Tap again and choose Allow.'
            : why === 'unauthorized'
              ? 'The sync passphrase does not match the server. Fix it under Sync first.'
              : `Could not finish: ${why}.`,
      );
    } finally {
      setBusy(false);
      refresh();
    }
  };

  return {
    state,
    busy,
    message,
    enable: run(async () => {
      await enablePush();
      const n = await testPush();
      return n > 0 ? 'On. A test notification is on its way to this phone.' : 'On, but the test did not arrive yet. Try Send a test in a minute.';
    }),
    test: run(async () => {
      const n = await testPush();
      return n > 0 ? `Sent to ${n} device${n === 1 ? '' : 's'}.` : 'No device received it. Turn notifications off and on again.';
    }),
    disable: run(async () => {
      await disablePush();
      return 'Off for this device.';
    }),
  };
}
