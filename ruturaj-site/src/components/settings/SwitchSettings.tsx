import { Card, inputCls } from '@/components/ui/primitives';
import { Field } from '@/components/ui/controls';
import { useAppState, useUpdateState } from '@/hooks/useAppState';
import { addDays, formatLong } from '@/engine/dates';

/**
 * The two dates the switch plan hangs on: two years in his current role, and
 * the Sunday the stories start. Everything else in the plan is counted from
 * these, so changing one moves the phases, the stories and the mail line.
 */
export function SwitchSettings() {
  const state = useAppState();
  const update = useUpdateState();
  const { twoYearMark, storiesFrom } = state.settings;

  return (
    <Card>
      <Field label="Two years in your current role" hint={`Applications open on this day: ${formatLong(twoYearMark)}.`}>
        <input
          type="date"
          className={inputCls}
          value={twoYearMark}
          onChange={(e) => {
            const v = e.target.value;
            if (v) update((d) => { d.settings.twoYearMark = v; });
          }}
        />
      </Field>
      <div className="mt-4">
        <Field
          label="Stories start"
          hint={
            storiesFrom < twoYearMark
              ? `From ${formatLong(storiesFrom)}, the Sunday 9:00 PM block takes two STAR stories a week.`
              : 'Pick a date before the two-year mark, so the stories are ready when applications open.'
          }
        >
          <input
            type="date"
            className={inputCls}
            value={storiesFrom}
            max={addDays(twoYearMark, -1)}
            onChange={(e) => {
              const v = e.target.value;
              if (v) update((d) => { d.settings.storiesFrom = v; });
            }}
          />
        </Field>
      </div>
    </Card>
  );
}
