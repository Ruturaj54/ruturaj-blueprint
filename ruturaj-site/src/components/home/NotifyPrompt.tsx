import { useState } from 'react';
import { BellRing } from 'lucide-react';
import { Card, Button } from '@/components/ui/primitives';
import { usePush } from '@/components/settings/usePush';

/** One card on My Day while notifications are off on this device; gone once they are on, or for this visit on Not now. */
export function NotifyPrompt() {
  const push = usePush();
  const [hidden, setHidden] = useState(false);
  if (hidden || push.state !== 'off') return push.message ? <p className="px-1 text-[12.5px] text-muted">{push.message}</p> : null;
  return (
    <Card tone="accent">
      <p className="flex items-center gap-1.5 text-[13.5px] font-medium text-fg">
        <BellRing size={15} className="text-accent" /> Let the plan come to you
      </p>
      <p className="mt-1 text-[12.5px] leading-snug text-muted">
        A notification as each block starts, a nudge if 5:30 PM passes with nothing open, the run, and the day close.
      </p>
      <div className="mt-2.5 flex gap-2">
        <Button variant="primary" size="sm" disabled={push.busy} onClick={() => void push.enable()}>
          Turn on
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setHidden(true)}>
          Not now
        </Button>
      </div>
    </Card>
  );
}
