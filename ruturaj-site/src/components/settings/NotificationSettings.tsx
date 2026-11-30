import { BellRing, BellOff, Send } from 'lucide-react';
import { Card, Button } from '@/components/ui/primitives';
import type { PushState } from '@/lib/push';
import { usePush } from './usePush';

const STATUS: Record<PushState, string> = {
  on: 'On for this device.',
  off: 'Off. Turn it on so the plan reaches you even when the app is closed.',
  'needs-install':
    'On an iPhone, notifications only work from the app on your Home Screen (Share, then Add to Home Screen), on iOS 16.4 or later. Open it from there and come back here.',
  'needs-sync': 'Set the sync passphrase first, under Sync above: the server needs it to know where to send.',
  denied: 'Blocked for this app. Allow notifications in your phone settings, then come back.',
  unsupported: 'This browser cannot receive push notifications.',
};

/**
 * Phone notifications: what he gets and the switch for this device. Each
 * device he wants them on is turned on from that device.
 */
export function NotificationSettings() {
  const push = usePush();
  const s = push.state;

  return (
    <Card>
      <p className="text-[13.5px] leading-snug text-fg">{s ? STATUS[s] : 'Checking this device…'}</p>
      <ul className="mt-2 space-y-1 text-[12.5px] leading-snug text-muted">
        <li>· Each study block as it starts: what to open first and the count so far.</li>
        <li>· A nudge fifteen minutes after block 1 if nothing is open, with the honest line.</li>
        <li>· The run at its time, and the day close with today&rsquo;s count.</li>
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        {s === 'off' && (
          <Button variant="primary" size="sm" disabled={push.busy} onClick={() => void push.enable()}>
            <BellRing size={14} /> Turn on notifications
          </Button>
        )}
        {s === 'on' && (
          <>
            <Button variant="outline" size="sm" disabled={push.busy} onClick={() => void push.test()}>
              <Send size={14} /> Send a test
            </Button>
            <Button variant="ghost" size="sm" disabled={push.busy} onClick={() => void push.disable()}>
              <BellOff size={14} /> Turn off
            </Button>
          </>
        )}
      </div>
      {push.message && <p className="mt-2 text-[12.5px] text-muted">{push.message}</p>}
    </Card>
  );
}
