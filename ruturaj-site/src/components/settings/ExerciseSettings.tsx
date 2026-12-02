import { Card, inputCls } from '@/components/ui/primitives';
import { Field } from '@/components/ui/controls';
import { useAppState, useUpdateState } from '@/hooks/useAppState';
import { daySlots, formatClockRange } from '@/engine/schedule';

/**
 * Where exercise sits on a weekday, read from the same routine as My Day: the
 * run and exercise after waking, the walk after block 2. The walk target is his.
 */
export function ExerciseSettings() {
  const { settings } = useAppState();
  const update = useUpdateState();
  const slots = daySlots(settings, 'weekday', 'morning');
  const rows = [
    { slot: slots.find((s) => s.kind === 'move'), name: 'Run + exercise', how: 'run start and end under Timetable' },
    { slot: slots.find((s) => s.kind === 'walk'), name: 'Walk', how: 'in the society, while you call home' },
  ];

  return (
    <Card>
      <div className="space-y-1.5 text-[13px] text-fg">
        {rows.map(
          (r) =>
            r.slot && (
              <p key={r.name}>
                {r.name} <span className="tnum font-medium">{formatClockRange(r.slot.start, r.slot.end)}</span>
                <span className="text-muted"> · {r.how}</span>
              </p>
            ),
        )}
      </div>

      <div className="mt-4 border-t border-line pt-4">
        <Field label="Walk target (km)" hint="Today’s numbers show the walk against this, and the week counts the days you reached it.">
          <input
            type="number"
            min={1}
            max={20}
            step={0.5}
            inputMode="decimal"
            className={inputCls}
            value={settings.walkTargetKm}
            onChange={(e) => {
              const n = Number(e.target.value);
              if (!Number.isFinite(n) || n <= 0) return;
              update((draft) => {
                draft.settings.walkTargetKm = Math.min(20, Math.max(1, Math.round(n * 2) / 2));
              });
            }}
          />
        </Field>
      </div>

      <p className="mt-3 text-[12.5px] leading-relaxed text-muted">
        Every run is in the morning. Missed one on a weekday? Move that day&rsquo;s run to the evening on My Day or
        on Fitness: it takes the break and the 7:45 PM session after block 1. Any day can also be a rest day, and that
        day&rsquo;s timetable follows.
      </p>
    </Card>
  );
}
