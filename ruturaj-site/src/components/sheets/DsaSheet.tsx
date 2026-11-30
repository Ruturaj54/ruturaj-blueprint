import { useMemo, useState } from 'react';
import { CalendarClock } from 'lucide-react';
import { useAppState } from '@/hooks/useAppState';
import { Card, ProgressBar } from '@/components/ui/primitives';
import { Segmented } from '@/components/ui/controls';
import { WatchList } from '@/components/ui/WatchList';
import { todayISO, addDays, formatShort } from '@/engine/dates';
import { streamOpen } from '@/engine/streams';
import { sheetMinutesOn } from '@/engine/extras';
import { SHEET, SHEET_PART_LABEL, sheetPart, sheetTopic, sheetProgress, sheetCoreDate, type SheetPart } from '@/engine/dsa-sheet';
import type { AmazonItem } from '@/engine/amazon';
import { watchFor } from '@/data/watch';
import { SheetTopicGroup } from './SheetTopicGroup';

const PARTS: ReadonlyArray<{ id: SheetPart; label: string }> = [
  { id: 'core', label: 'Core' },
  { id: 'more', label: 'Second pass' },
  { id: 'extra', label: 'Extra' },
];

/** The problems of one part, grouped by pattern in sheet order. */
function groupsOf(part: SheetPart): Array<{ topic: string; items: AmazonItem[] }> {
  const out: Array<{ topic: string; items: AmazonItem[] }> = [];
  for (const item of SHEET.filter((i) => sheetPart(i) === part)) {
    const topic = sheetTopic(item);
    const last = out[out.length - 1];
    if (last && last.topic === topic) last.items.push(item);
    else out.push({ topic, items: [item] });
  }
  return out;
}

/**
 * The DSA sheet: every LeetCode problem from the paused prep tracker, core
 * first, grouped by pattern. Ticking asks how it went and schedules the cold
 * re-solve; My Day plans the next problems into the sheet blocks each day.
 */
export function DsaSheet() {
  const state = useAppState();
  const today = todayISO();
  const [part, setPart] = useState<SheetPart>('core');
  const progress = sheetProgress(state);
  const coreDate = useMemo(() => {
    const dsaOpen = streamOpen(state, 'dsa');
    const week = Array.from({ length: 7 }, (_, i) => sheetMinutesOn(state, addDays(today, i), dsaOpen));
    return sheetCoreDate(state, today, week);
  }, [state, today]);
  const groups = useMemo(() => groupsOf(part), [part]);
  const firstOpen = groups.findIndex((g) => g.items.some((i) => !state.amazon.items[i.key]));

  return (
    <div className="space-y-3">
      <Card>
        <p className="tnum text-[14px] font-medium text-fg">
          {progress.done} of {progress.total} problems · core {progress.coreDone} of {progress.coreTotal}
        </p>
        <ProgressBar value={Math.round((progress.coreDone / progress.coreTotal) * 100)} tone="dsa" className="mt-2" />
        <p className="mt-2 flex items-start gap-1.5 text-[13px] leading-snug text-fg">
          <CalendarClock size={14} className="mt-0.5 shrink-0 text-dsa" />
          {progress.coreDone === progress.coreTotal
            ? 'Every core problem is logged. The second pass is next.'
            : coreDate
              ? `At 45 minutes a weeknight and an hour on Sunday, the core problems are done by ${formatShort(coreDate)}. Once Alpha is done, its blocks join the sheet.`
              : 'No sheet block is in your usual week, so nothing is forecast.'}
        </p>
        <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
          {progress.independent} solved on your own the first time. Tick a problem when it is solved and say how: on your
          own, with a hint, or from the solution. Anything short of on your own comes back as a cold re-solve. Problems,
          tiers and the asked marks come from the prep tracker&rsquo;s sources; the order is our own estimate.
        </p>
      </Card>

      <Card className="p-2">
        <p className="px-3 pb-2 pt-2 text-[12.5px] leading-snug text-muted">
          Stuck after 30 honest minutes? Watch one solution, then re-solve it cold the next day.
        </p>
        <WatchList picks={watchFor('dsa')} />
      </Card>

      <Segmented value={part} options={PARTS} onChange={setPart} layoutId="sheet-parts" />
      <p className="px-1 text-[12px] text-faint">{SHEET_PART_LABEL[part]}</p>
      {groups.map((g, i) => (
        <SheetTopicGroup
          key={`${part}-${g.topic}-${i}`}
          topic={g.topic}
          items={g.items}
          done={g.items.filter((it) => state.amazon.items[it.key]).length}
          date={today}
          initiallyOpen={i === firstOpen}
        />
      ))}
    </div>
  );
}
