import { useMemo } from 'react';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { useAppState } from '@/hooks/useAppState';
import { Card } from '@/components/ui/primitives';
import { cn } from '@/lib/cn';
import { daysBetween, formatShort } from '@/engine/dates';
import { switchForecast, type TrackEta } from '@/engine/switch-plan';

function Row({ label, sub, eta, mark }: { label: string; sub: string; eta: TrackEta; mark: string }) {
  const late = !eta.done && eta.date ? daysBetween(mark, eta.date) : 0;
  return (
    <div className="flex items-center gap-3 border-t border-line py-2.5 first:border-t-0">
      <div className="min-w-0 flex-1">
        <p className="text-[13.5px] font-medium leading-snug text-fg">{label}</p>
        <p className="text-[11.5px] text-faint">{sub}</p>
      </div>
      {eta.done ? (
        <span className="inline-flex items-center gap-1 text-[13px] text-success"><CheckCircle2 size={14} /> Done</span>
      ) : !eta.date ? (
        <span className="text-[13px] text-faint">No forecast</span>
      ) : (
        <span className={cn('tnum inline-flex shrink-0 items-center gap-1 text-[13px]', late > 0 ? 'text-warn' : 'text-success')}>
          {late > 0 ? <AlertTriangle size={14} /> : <CheckCircle2 size={14} />}
          {formatShort(eta.date)}
          {late > 0 && <span className="text-[11.5px] text-faint">· {late}d after</span>}
        </span>
      )}
    </div>
  );
}

/**
 * Everything the switch needs, against two years in his current role, at
 * today's pace: both courses from the planner's forecast, the DSA sheet's
 * core problems and the P0 system design topics from a usual week.
 */
export function SwitchForecast({ today }: { today: string }) {
  const state = useAppState();
  const mark = state.settings.twoYearMark;
  const f = useMemo(() => switchForecast(state, today), [state, today]);

  return (
    <Card>
      <p className="text-[14px] font-medium text-fg">Ready by {formatShort(mark)}?</p>
      <div className="mt-2">
        <Row label="Course 1 · Apna AI/ML" sub="2 h 45 every weekday (5:30 and 7:45 PM), 3–4 h on weekend days" eta={f.course1} mark={mark} />
        <Row label="Java DSA · Alpha" sub="9:00 PM every weeknight, an hour each weekend day" eta={f.alpha} mark={mark} />
        <Row label="DSA sheet · core problems" sub="45 min a night, an hour on Sunday" eta={f.sheetCore} mark={mark} />
        <Row label="System design · P0 topics" sub="Two hours on Saturday; 45 min every weekday once Apna is done" eta={f.designP0} mark={mark} />
      </div>
      <p className="mt-2 text-[11.5px] leading-snug text-faint">
        Forecasts at today&rsquo;s pace from what is ticked. Once Alpha is done its block goes to the DSA sheet, so the
        sheet speeds up from then.
      </p>
    </Card>
  );
}
