import { useMemo } from 'react';
import { CheckCircle2, AlertTriangle, Scale } from 'lucide-react';
import { useAppState, useUpdateState } from '@/hooks/useAppState';
import { Card, Button } from '@/components/ui/primitives';
import { cn } from '@/lib/cn';
import { daysBetween, formatShort } from '@/engine/dates';
import { sprintComparison, designForecast, type TrackEta } from '@/engine/switch-plan';

function Cell({ eta, mark }: { eta: TrackEta; mark: string }) {
  if (eta.done) return <span className="inline-flex items-center gap-1 text-success"><CheckCircle2 size={13} /> Done</span>;
  if (!eta.date) return <span className="text-faint">No forecast</span>;
  const ok = eta.date <= mark;
  return (
    <span className={cn('tnum inline-flex items-center gap-1', ok ? 'text-success' : 'text-warn')}>
      {ok ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
      {formatShort(eta.date)}
    </span>
  );
}

function Head({ label, current }: { label: string; current: boolean }) {
  return (
    <div className={cn('p-2.5', current && 'bg-accent-soft')}>
      <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-muted">{label}</p>
      <p className={cn('text-[10.5px] font-semibold', current ? 'text-accent' : 'text-transparent')} aria-hidden={!current}>
        Now
      </p>
    </div>
  );
}

function Row({ label, on, off, sprint, mark }: { label: string; on: TrackEta; off: TrackEta; sprint: boolean; mark: string }) {
  return (
    <>
      <div className="border-t border-line p-2.5 text-muted">{label}</div>
      <div className={cn('border-t border-line p-2.5', sprint && 'bg-accent-soft')}>
        <Cell eta={on} mark={mark} />
      </div>
      <div className={cn('border-t border-line p-2.5', !sprint && 'bg-accent-soft')}>
        <Cell eta={off} mark={mark} />
      </div>
    </>
  );
}

/**
 * The two courses against the two-year mark, with the AI sprint on and off,
 * from what is ticked today at the planner's own pace. When one setting
 * closes both courses sooner, it is one tap away.
 */
export function SwitchForecast({ today }: { today: string }) {
  const state = useAppState();
  const update = useUpdateState();
  const mark = state.settings.twoYearMark;
  const cmp = useMemo(() => sprintComparison(state, today), [state, today]);
  const design = useMemo(() => designForecast(state, today), [state, today]);
  const sprint = state.settings.aiSprint;
  const wantOff = cmp.better === false && sprint;
  const wantOn = cmp.better === true && !sprint;
  const better = wantOff ? cmp.off : wantOn ? cmp.on : null;
  const worse = wantOff ? cmp.on : wantOn ? cmp.off : null;
  const gain = better?.both && worse?.both ? daysBetween(better.both, worse.both) : 0;

  return (
    <Card>
      <p className="text-[14px] font-medium text-fg">The courses against {formatShort(mark)}</p>
      <div className="mt-3 grid grid-cols-3 overflow-hidden rounded-[12px] border border-line text-[13px]">
        <div className="p-2.5" />
        <Head label="Sprint on" current={sprint} />
        <Head label="Balanced" current={!sprint} />
        <Row label="Course 1" on={cmp.on.course1} off={cmp.off.course1} sprint={sprint} mark={mark} />
        <Row label="Java DSA" on={cmp.on.alpha} off={cmp.off.alpha} sprint={sprint} mark={mark} />
      </div>

      {better ? (
        <div className="mt-3 rounded-[12px] border border-accent/30 bg-accent-soft p-3">
          <p className="flex items-start gap-1.5 text-[13px] leading-snug text-fg">
            <Scale size={14} className="mt-0.5 shrink-0 text-accent" />
            {wantOff
              ? `Balanced closes both courses by ${formatShort(better.both ?? mark)}, ${gain} days sooner. First rounds test DSA, so Java DSA should be ready when applications open.`
              : `The sprint closes both courses by ${formatShort(better.both ?? mark)}, ${gain} days sooner.`}
          </p>
          <Button size="sm" variant="primary" className="mt-2.5" onClick={() => update((d) => { d.settings.aiSprint = !wantOff; })}>
            {wantOff ? 'Balance for the switch' : 'Turn the sprint on'}
          </Button>
        </div>
      ) : (
        <p className="mt-3 text-[13px] leading-snug text-muted">
          {cmp.better === null ? 'Both settings close the courses together now; keep either.' : 'This is the faster setting for closing both courses.'}
        </p>
      )}

      <p className="mt-3 border-t border-line pt-3 text-[13px] leading-snug text-fg">
        System design, Saturdays:{' '}
        {design.p0Done === design.p0Total
          ? 'every P0 topic is done.'
          : design.p0Date
            ? `the P0 topics close by ${formatShort(design.p0Date)} (${design.p0Done} of ${design.p0Total} done).`
            : 'no block in your usual week.'}
      </p>
      <p className="mt-2 text-[11.5px] leading-snug text-faint">
        Forecasts are the planner&rsquo;s own pace from what is ticked today. Which setting to pick is our own inference.
      </p>
    </Card>
  );
}
