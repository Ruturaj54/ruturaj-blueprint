import { AlarmClock } from 'lucide-react';
import { Card, Button } from '@/components/ui/primitives';
import { useAppState } from '@/hooks/useAppState';
import { useAlarm } from '@/hooks/useAlarm';
import { useClock } from '@/hooks/useClock';
import { formatClock, dayClock } from '@/engine/clock';
import { nextAlarm } from '@/engine/alarm';

/** From 9:00 PM: tomorrow's alarm and one tap to the screen that arms it. */
export function AlarmPrompt({ onOpen }: { onOpen: () => void }) {
  const state = useAppState();
  const alarm = useAlarm();
  const clock = useClock();
  const next = nextAlarm(state.settings, state.wake);
  if (!next || alarm.phase !== 'off' || dayClock(clock) < dayClock('21:00')) return null;
  return (
    <Card className="flex items-center gap-3">
      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
        <AlarmClock size={18} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-semibold text-fg">Alarm at {formatClock(next.time)}</p>
        <p className="text-[12.5px] text-muted">Arm it before you sleep: charger in, volume up, screen open.</p>
      </div>
      <Button variant="primary" onClick={onOpen}>
        Arm
      </Button>
    </Card>
  );
}
