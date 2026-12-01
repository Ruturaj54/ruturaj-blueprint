import { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { ChevronDown, Info, CornerDownRight } from 'lucide-react';
import { Card, Chip } from '@/components/ui/primitives';
import { TaskCheckbox } from '@/components/ui/controls';
import { MissButton, MissedNote } from '@/components/ui/MissButton';
import { LessonLink } from './LessonMeta';
import { cn } from '@/lib/cn';
import { spring } from '@/lib/motion';
import { formatShort } from '@/engine/dates';
import type { ScoreReason } from '@/engine/priority';
import type { Coach } from '@/engine/types';

/** One mission: tick it, and open "how and why" for the coaching or the ranking. */
export function MissionCard({
  index,
  title,
  priority,
  meta,
  rationale,
  reasons,
  score,
  coach,
  checked,
  onToggle,
  missed = false,
  onMiss,
  split,
  link,
}: {
  index: number;
  id: string;
  title: string;
  priority?: React.ReactNode;
  meta: React.ReactNode;
  rationale?: string;
  reasons?: ScoreReason[];
  score?: number;
  coach?: Coach;
  checked: boolean;
  onToggle: (next: boolean) => void;
  /** Marked not done today; with onMiss the card shows the cross. */
  missed?: boolean;
  onMiss?: (next: boolean) => void;
  /** Where the lesson's time goes, e.g. "Watch ~55m · Practice ~20m · Notes ~15m". */
  split?: string;
  /** The lesson's resource, opened outside the tick button. */
  link?: { label: string; url: string };
}) {
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const hasDetail = Boolean(rationale || reasons?.length || coach);

  return (
    <Card className={cn('p-0', missed && !checked && 'border-danger/40')}>
      <div className="flex items-start gap-1 p-1">
        <span className="tnum mt-[18px] pl-3 font-mono text-[11px] text-faint">
          {index + 1}
        </span>
        <TaskCheckbox
          checked={checked}
          onChange={onToggle}
          label={
            <span className="flex flex-wrap items-center gap-2">
              {title}
              {priority}
            </span>
          }
          sublabel={
            <>
              <span className="mt-1.5 flex flex-wrap gap-1.5">{meta}</span>
              {missed && !checked && <MissedNote />}
            </>
          }
        />
        {onMiss && !checked && <MissButton missed={missed} onChange={onMiss} label={title} />}
      </div>
      {(split || link) && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 pb-3 ps-[52px]">
          {split && <span className="tnum text-[12px] text-muted">{split}</span>}
          {link && <LessonLink label={link.label} url={link.url} />}
        </div>
      )}

      {hasDetail && (
        <>
          <motion.button
            type="button"
            whileTap={reduce ? undefined : { scale: 0.99 }}
            transition={spring}
            onClick={() => setOpen((v) => !v)}
            className="flex min-h-[44px] w-full items-center gap-1.5 border-t border-line px-4 text-[12px] text-muted transition-colors hover:text-fg"
          >
            <Info size={13} />
            {coach ? 'Ruturaj, do this — how and why' : 'Why this'}
            <motion.span
              animate={{ rotate: open ? 180 : 0 }}
              transition={reduce ? { duration: 0 } : spring}
              className="ml-auto"
            >
              <ChevronDown size={14} />
            </motion.span>
          </motion.button>
          <AnimatePresence initial={false}>
            {open && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={reduce ? { duration: 0 } : { duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="space-y-3 border-t border-line px-4 py-3">
                  {coach && (
                    <>
                      <p className="text-[14px] font-medium leading-relaxed text-fg">{coach.doThis}</p>
                      <Detail title="Why it helps — evidence" body={coach.why} />
                      <Detail title="Go harder" body={coach.harder} />
                      <Detail title="Proof by tonight" body={coach.proof} />
                    </>
                  )}
                  {rationale && (
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.12em] text-faint">
                        Evidence
                      </p>
                      <p className="mt-1 text-[13px] text-muted">{rationale}</p>
                    </div>
                  )}
                  {reasons && reasons.length > 0 && (
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.12em] text-faint">
                        Ranking · score {score}
                      </p>
                      <ul className="mt-1.5 space-y-1">
                        {reasons.map((r) => (
                          <li
                            key={r.label}
                            className="flex items-baseline justify-between gap-3 text-[12px]"
                          >
                            <span className="text-muted">{r.label}</span>
                            <span
                              className={`tnum font-mono ${
                                r.points >= 0 ? 'text-success' : 'text-danger'
                              }`}
                            >
                              {r.points > 0 ? '+' : ''}
                              {r.points}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </Card>
  );
}

function Detail({ title, body }: { title: string; body: string }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-[0.12em] text-faint">{title}</p>
      <p className="mt-1 text-[13px] leading-relaxed text-muted">{body}</p>
    </div>
  );
}

/** Marks work planned on an earlier day and not yet finished. */
export function CarriedChip({ from }: { from: string }) {
  return (
    <Chip tone="accent">
      <CornerDownRight size={11} />
      Carried from {formatShort(from)}
    </Chip>
  );
}
