import { AlarmClock, CalendarClock } from 'lucide-react';
import { Card, Button } from '@/components/ui/primitives';
import { formatLong } from '@/engine/dates';
import { formatClock } from '@/engine/clock';
import { useAppState } from '@/hooks/useAppState';

/**
 * The evening before a scheduled Day 1: what tonight is for, and that the
 * plan below is Day 1's preview. Nothing nudges or scores until the day comes.
 */
export function UpcomingBanner({ startsOn, onAlarm }: { startsOn: string; onAlarm: () => void }) {
  const { settings } = useAppState();
  const first = settings.alarmTimes[0];
  return (
    <Card tone="accent">
      <p className="flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[0.12em] text-accent">
        <CalendarClock size={13} /> Day 1 is {formatLong(startsOn)}
      </p>
      <p className="mt-1.5 text-[13.5px] leading-snug text-fg">
        Tonight is for getting ready: arm the alarm{first ? ` for ${formatClock(first)}` : ''}, lay out your running kit,
        lights out by {settings.studyBlock3End === '00:00' ? 'midnight' : formatClock(settings.studyBlock3End)}. Below is Day 1&rsquo;s plan as a preview; nothing is
        scored before then.
      </p>
      <Button variant="primary" className="mt-3 w-full sm:w-auto" onClick={onAlarm}>
        <AlarmClock size={15} />
        Set up the alarm
      </Button>
    </Card>
  );
}
