import { useMemo } from 'react';
import { CalendarClock } from 'lucide-react';
import { useAppState, useUpdateState } from '@/hooks/useAppState';
import { Card, ProgressBar } from '@/components/ui/primitives';
import { WatchList } from '@/components/ui/WatchList';
import { todayISO, formatShort } from '@/engine/dates';
import { formatHM } from '@/engine/schedule';
import { todayWork } from '@/engine/today-items';
import { tickExtra } from '@/engine/extras';
import { designForecast } from '@/engine/switch-plan';
import { DESIGN_TOPICS, DESIGN_REFERENCES } from '@/data/system-design';
import { watchFor } from '@/data/watch';
import { DesignTopicRow } from './DesignTopicRow';

function forecastLine(f: ReturnType<typeof designForecast>): string {
  if (f.done === f.total) return 'Every topic is done. Keep one practice design a week so it stays warm.';
  if ((f.weekly === 0 && f.weeklyFull === 0) || !f.allDate) return 'No system design block is in your usual week, so nothing is forecast.';
  const pace = f.fullFrom
    ? `At ${formatHM(f.weekly)} a week while Apna runs, ${formatHM(f.weeklyFull)} from ${formatShort(f.fullFrom)}`
    : `At ${formatHM(f.weekly)} a week`;
  if (f.p0Done === f.p0Total) return `${pace}: every P0 topic is done; the whole list closes by ${formatShort(f.allDate)}.`;
  return `${pace}: the P0 topics close by ${formatShort(f.p0Date ?? f.allDate)}, the whole list by ${formatShort(f.allDate)}.`;
}

/**
 * System design for the switch: the syllabus in study order, ticked when he
 * can explain a topic without notes. The design blocks (Saturday afternoon,
 * and after block 1 on a weekday once Apna is done) take topics from the top
 * of this list, so the order here is the order of the weeks.
 */
export function DesignList() {
  const state = useAppState();
  const update = useUpdateState();
  const today = todayISO();
  const forecast = useMemo(() => designForecast(state, today), [state, today]);
  const plannedIds = useMemo(() => todayWork(state, today).plannedIds, [state, today]);
  const nextId = DESIGN_TOPICS.find((t) => !state.foundation[t.id])?.id;
  const pct = Math.round((forecast.done / forecast.total) * 100);

  return (
    <div className="space-y-3">
      <Card>
        <p className="tnum text-[14px] font-medium text-fg">
          {forecast.done} of {forecast.total} topics · P0 {forecast.p0Done} of {forecast.p0Total}
        </p>
        <ProgressBar value={pct} tone="amazon" className="mt-2" />
        <p className="mt-2 flex items-start gap-1.5 text-[13px] leading-snug text-fg">
          <CalendarClock size={14} className="mt-0.5 shrink-0 text-amazon" />
          {forecastLine(forecast)}
        </p>
        <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
          High-level design and low-level design, in study order: each idea comes just before the practice design that uses
          it. Tick a topic when you can explain it out loud without notes. Topics are general advice from the references at
          the end; the tiers, minutes and order are our own estimate.
        </p>
      </Card>

      <Card className="p-2">
        <p className="px-3 pb-1 pt-2 text-[14px] font-medium text-fg">What to watch</p>
        <p className="px-3 pb-2 text-[12.5px] leading-snug text-muted">
          One channel per subject; open the backup only when the first one did not land. Each topic below also has a
          YouTube search in English and in Hindi.
        </p>
        <WatchList picks={[...watchFor('hld'), ...watchFor('lld')]} />
      </Card>

      {DESIGN_TOPICS.map((t, i) => (
        <DesignTopicRow
          key={t.id}
          n={i + 1}
          topic={t}
          done={Boolean(state.foundation[t.id])}
          next={t.id === nextId}
          onToggle={(v) => update((d) => tickExtra(d, { id: t.id, kind: 'design' }, v, today, plannedIds))}
        />
      ))}

      <Card>
        <p className="text-[14px] font-medium text-fg">References</p>
        <ul className="mt-2 space-y-2">
          {DESIGN_REFERENCES.map((r) => (
            <li key={r.title} className="text-[13px] leading-snug">
              <span className="text-fg">{r.title}</span>
              <span className="text-faint"> · {r.by}</span>
              <span className="block text-muted">{r.use}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
