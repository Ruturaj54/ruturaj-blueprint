import { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { ChevronDown, Pencil } from 'lucide-react';
import { inputCls } from '@/components/ui/primitives';
import { Field } from '@/components/ui/controls';
import { useAppState, useUpdateState } from '@/hooks/useAppState';
import { spring } from '@/lib/motion';

const FIELDS = [
  { key: 'stackMorning', label: 'On waking', placeholder: 'Morning supplement' },
  { key: 'stackAfterRun', label: 'After the run', placeholder: 'Protein shake' },
  { key: 'stackNight', label: 'At night, with warm milk', placeholder: 'Night supplement' },
] as const;

/**
 * His own names for the daily stack. They live in the private synced settings
 * (the code is public), and replace the generic labels in the timetable, the
 * habit list and the reminders. Doses are his to follow from the label or a
 * doctor; the app records, it never sets one.
 */
export function StackNames() {
  const state = useAppState();
  const update = useUpdateState();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);

  return (
    <div className="border-t border-line px-3 pb-2 pt-2">
      <motion.button
        type="button"
        onClick={() => setOpen((v) => !v)}
        whileTap={reduce ? undefined : { scale: 0.98 }}
        transition={spring}
        aria-expanded={open}
        className="flex min-h-[40px] w-full items-center gap-2 text-left text-[12.5px] text-muted"
      >
        <Pencil size={13} />
        Name your daily stack
        <ChevronDown size={14} className={`ml-auto transition-transform ${open ? 'rotate-180' : ''}`} />
      </motion.button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={spring}
            className="overflow-hidden"
          >
            <div className="grid gap-3 pb-2 pt-1 sm:grid-cols-3">
              {FIELDS.map((f) => (
                <Field key={f.key} label={f.label}>
                  <input
                    className={inputCls}
                    value={state.settings[f.key]}
                    placeholder={f.placeholder}
                    maxLength={40}
                    autoComplete="off"
                    onChange={(e) =>
                      update((d) => {
                        d.settings[f.key] = e.target.value;
                      })
                    }
                  />
                </Field>
              ))}
            </div>
            <p className="pb-1 text-[11.5px] leading-relaxed text-faint">
              Saved privately with your synced data, not in the app’s public code. Take each one as its label or your
              doctor says; the app only reminds and records.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
