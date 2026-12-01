import { motion, useReducedMotion } from 'framer-motion';
import { ExternalLink } from 'lucide-react';
import { spring } from '@/lib/motion';
import { formatHM } from '@/engine/schedule';
import { timeSplit } from '@/engine/time-split';
import type { ProofType } from '@/engine/types';

/** "Watch ~55m · Practice ~20m · Notes ~15m": where the lesson's time goes (our estimate). */
export function splitText(minutes: number, proof: ProofType): string {
  const t = timeSplit(minutes, proof);
  return [`Watch ~${formatHM(t.watch)}`, t.practice > 0 ? `Practice ~${formatHM(t.practice)}` : '', `Notes ~${formatHM(t.notes)}`]
    .filter(Boolean)
    .join(' · ');
}

/** Opens the lesson's resource; sits outside the tick button so a tap never ticks. */
export function LessonLink({ label, url }: { label: string; url: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      whileTap={reduce ? undefined : { scale: 0.96 }}
      transition={spring}
      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-[12px] font-medium text-fg hover:bg-raised"
    >
      <ExternalLink size={12} className="text-faint" />
      {label}
    </motion.a>
  );
}
