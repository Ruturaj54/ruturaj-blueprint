import { Card, inputCls } from '@/components/ui/primitives';
import { Field } from '@/components/ui/controls';
import { useAppState, useUpdateState } from '@/hooks/useAppState';
import { daySlots } from '@/engine/schedule';

/**
 * Where exercise sits on a weekday, read from the same routine as My Day: the
 * home workout after waking, the run after block 1, the walk after block 2.
 * The walk target is his.
 */
export function ExerciseSettings() {
  const { settings } = useAppState();
  const update = useUpdateState();
  const slots = daySlots(settings, 'weekday', 'evening');
  const rows = [
    { slot: slots.find((s) => s.kind === 'workout'), name: 'Home workout', how: 'Home workout start and end under Timetable' },
    { slot: slots.find((s) => s.kind === 'move'), name: 'Run', how: 'from the end of block 1 to dinner' },
    { slot: slots.find((s) => s.kind === 'walk'), name: 'Walk', how: 'in the society, while you call home' },
  ];

  return (
    <Card>
      <div className="space-y-1.5 text-[13px] text-fg">
        {rows.map(
          (r) =>
            r.slot && (
              <p key={r.name}>
                {r.name} <span className="tnum font-medium">{r.slot.start} – {r.slot.end}</span>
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
        Weekday runs are at the end of block 1; weekend runs are in the morning. Any single day can be marked as
        rest on My Day or on Fitness, and that day&rsquo;s timetable follows.
      </p>
    </Card>
  );
}
