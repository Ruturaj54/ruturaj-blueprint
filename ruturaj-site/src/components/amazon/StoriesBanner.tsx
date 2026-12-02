import { CalendarClock, Mic } from 'lucide-react';
import { useAppState } from '@/hooks/useAppState';
import { Banner } from '@/components/ui/controls';
import { todayISO, formatLong, formatShort } from '@/engine/dates';
import { switchPhases, storiesBefore } from '@/engine/switch-plan';

/**
 * Stories wait for the skills: they start on his story date (3 Jan by
 * default) in the Sunday 21:00 block, two a week, so the evenings before it
 * go to the courses and system design.
 */
export function StoriesBanner() {
  const state = useAppState();
  const today = todayISO();
  const from = state.settings.storiesFrom;
  const interviews = switchPhases(state, today).find((p) => p.id === 'interview')?.from ?? state.settings.twoYearMark;
  const ready = storiesBefore(state, interviews);

  if (today < from) {
    return (
      <Banner tone="amazon" icon={<CalendarClock size={15} className="text-amazon" />}>
        <p className="font-medium text-fg">Stories start on {formatLong(from)}.</p>
        <p className="mt-1 text-muted">
          Skills come first until then. From that day the Sunday 9:00 PM block takes two stories a week, about {ready} before
          interviews begin on {formatShort(interviews)}. Tick one early only if it is written and said aloud already.
        </p>
      </Banner>
    );
  }
  return (
    <Banner tone="amazon" icon={<Mic size={15} className="text-amazon" />}>
      <p className="font-medium text-fg">Two stories every Sunday at 9:00 PM.</p>
      <p className="mt-1 text-muted">
        They come in the order below and My Day lists them that evening. Write each in STAR form, then say it aloud once
        without notes before you tick it.
      </p>
    </Banner>
  );
}
