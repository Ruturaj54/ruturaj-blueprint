import { motion, useReducedMotion } from 'framer-motion';
import { ExternalLink, PlayCircle, BookOpen } from 'lucide-react';
import { Chip } from '@/components/ui/primitives';
import { spring } from '@/lib/motion';
import { cn } from '@/lib/cn';
import { WATCH_AREA_LABEL, type WatchArea, type WatchPick } from '@/data/watch';

/** Opens outside the app; YouTube and course pages are links, never embeds. */
function PickRow({ pick }: { pick: WatchPick }) {
  const reduce = useReducedMotion();
  const course = !pick.url.includes('youtube.com');
  const Icon = course ? BookOpen : PlayCircle;
  return (
    <motion.a
      href={pick.url}
      target="_blank"
      rel="noopener noreferrer"
      whileTap={reduce ? undefined : { scale: 0.985 }}
      transition={spring}
      className="flex min-h-[44px] items-start gap-3 rounded-[12px] p-3 transition-colors hover:bg-raised"
    >
      <Icon size={18} className={cn('mt-0.5 shrink-0', pick.main ? 'text-accent' : 'text-faint')} />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-1.5">
          <span className="text-[14px] font-medium leading-snug text-fg">{pick.name}</span>
          <Chip tone={pick.lang === 'English' ? 'default' : 'info'}>{pick.lang}</Chip>
          {pick.main && <Chip tone="accent">Start here</Chip>}
        </span>
        {pick.by && <span className="mt-0.5 block text-[12px] text-faint">{pick.by}</span>}
        <span className="mt-1 block text-[12.5px] leading-snug text-muted">{pick.use}</span>
      </span>
      <ExternalLink size={14} className="mt-1 shrink-0 text-faint" />
    </motion.a>
  );
}

/** Picks grouped by subject, in the order given. */
export function WatchList({ picks }: { picks: readonly WatchPick[] }) {
  const areas = [...new Set(picks.map((p) => p.area))] as WatchArea[];
  return (
    <div className="space-y-3">
      {areas.map((area) => (
        <div key={area}>
          <p className="px-3 text-[11px] font-bold uppercase tracking-[0.1em] text-faint">{WATCH_AREA_LABEL[area]}</p>
          <div className="mt-1">
            {picks
              .filter((p) => p.area === area)
              .map((p) => (
                <PickRow key={p.id} pick={p} />
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}
