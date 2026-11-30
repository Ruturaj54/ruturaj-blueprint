import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown, Search } from 'lucide-react';
import { Card, Chip, PriorityPill } from '@/components/ui/primitives';
import { TaskCheckbox } from '@/components/ui/controls';
import { spring } from '@/lib/motion';
import { cn } from '@/lib/cn';
import { formatHM } from '@/engine/schedule';
import { DESIGN_GROUP_LABEL, type DesignTopic } from '@/data/system-design';
import { DESIGN_SEARCH, ytSearch } from '@/data/watch';

function SearchLink({ label, q }: { label: string; q: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.a
      href={ytSearch(q)}
      target="_blank"
      rel="noopener noreferrer"
      whileTap={reduce ? undefined : { scale: 0.96 }}
      transition={spring}
      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-[12px] font-medium text-fg hover:bg-raised"
    >
      <Search size={12} className="text-faint" />
      {label}
    </motion.a>
  );
}

/** One topic: tick it when you can explain it without notes; open it for what to cover and where to watch. */
export function DesignTopicRow({
  n,
  topic,
  done,
  next,
  onToggle,
}: {
  n: number;
  topic: DesignTopic;
  done: boolean;
  next: boolean;
  onToggle: (next: boolean) => void;
}) {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(next);
  const q = DESIGN_SEARCH[topic.id] ?? topic.title;

  return (
    <Card className={cn('p-0', next && !done && 'border-amazon/50')} animate={false}>
      <div className="flex items-start gap-1 p-1">
        <span className="tnum mt-[18px] w-6 shrink-0 pl-2 text-right font-mono text-[11px] text-faint">{n}</span>
        <TaskCheckbox
          tone="amazon"
          checked={done}
          onChange={onToggle}
          label={
            <span className="flex flex-wrap items-center gap-2">
              {topic.title}
              <PriorityPill priority={topic.tier} />
            </span>
          }
          sublabel={
            <span className="mt-1.5 flex flex-wrap gap-1.5">
              <Chip tone="amazon">{DESIGN_GROUP_LABEL[topic.group]}</Chip>
              <Chip>{formatHM(topic.minutes)}</Chip>
              {next && !done && <Chip tone="accent">Up next</Chip>}
            </span>
          }
        />
      </div>
      <motion.button
        type="button"
        aria-expanded={open}
        whileTap={reduce ? undefined : { scale: 0.99 }}
        transition={spring}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-[44px] w-full items-center gap-1.5 border-t border-line px-4 text-[12px] text-muted transition-colors hover:text-fg"
      >
        What to cover, and where to watch
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={reduce ? { duration: 0 } : spring} className="ms-auto">
          <ChevronDown size={14} />
        </motion.span>
      </motion.button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={reduce ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{ duration: reduce ? 0 : 0.22, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4">
              <p className="text-[13px] leading-relaxed text-muted">{topic.why}</p>
              <ol className="mt-2 list-decimal space-y-1 ps-5 text-[13px] leading-snug text-fg">
                {topic.covers.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ol>
              <div className="mt-3 flex flex-wrap gap-2">
                <SearchLink label="Watch in English" q={q} />
                <SearchLink label="Watch in Hindi" q={`${q} in hindi`} />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
