import { useState } from 'react';
import { motion } from 'framer-motion';
import { UtensilsCrossed, Ban, ArrowRight, Check } from 'lucide-react';
import { Card, SectionTitle, Chip } from '@/components/ui/primitives';
import { Segmented } from '@/components/ui/controls';
import { listContainer, listItem } from '@/lib/motion';
import { DAILY_MEALS, AVOID, PRINCIPLES, SIX_PACK_PATH } from '@/data/nutrition';

type Tab = 'day' | 'avoid' | 'abs';
const TABS: ReadonlyArray<{ id: Tab; label: string }> = [
  { id: 'day', label: 'Daily food' },
  { id: 'avoid', label: 'Avoid' },
  { id: 'abs', label: 'Abs path' },
];

/**
 * Food and the road to visible abs, on his diet (vegetarian plus eggs).
 * General guidance, labelled as such; never a dose or a diagnosis.
 */
export function NutritionCard() {
  const [tab, setTab] = useState<Tab>('day');

  return (
    <section>
      <SectionTitle action={<Chip>Veg + eggs</Chip>}>
        <span className="inline-flex items-center gap-1.5">
          <UtensilsCrossed size={13} />
          Food for fat loss
        </span>
      </SectionTitle>
      <Card>
        <Segmented value={tab} options={TABS} onChange={setTab} layoutId="nutrition-tabs" />

        <motion.div key={tab} variants={listContainer} initial="hidden" animate="show" className="mt-4">
          {tab === 'day' && (
            <ol className="space-y-3.5">
              {DAILY_MEALS.map((m) => (
                <motion.li key={m.time} variants={listItem} className="flex gap-3">
                  <span className="mt-[3px] w-[92px] shrink-0 text-[11px] font-semibold uppercase tracking-[0.08em] text-faint">{m.time}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-semibold text-fg">{m.name}</p>
                    <ul className="mt-1 space-y-1">
                      {m.options.map((o) => (
                        <li key={o} className="text-[13px] leading-snug text-muted">
                          {o}
                        </li>
                      ))}
                    </ul>
                  </div>
                </motion.li>
              ))}
            </ol>
          )}

          {tab === 'avoid' && (
            <ul className="space-y-2.5">
              {AVOID.map((a) => (
                <motion.li key={a.item} variants={listItem} className="rounded-[12px] border border-line bg-raised p-3">
                  <p className="flex items-start gap-2 text-[13.5px] font-medium text-fg">
                    <Ban size={14} className="mt-[3px] shrink-0 text-danger" />
                    {a.item}
                  </p>
                  <p className="mt-1 flex items-start gap-2 text-[12.5px] leading-snug text-muted">
                    <ArrowRight size={13} className="mt-[3px] shrink-0 text-success" />
                    {a.swap}
                  </p>
                </motion.li>
              ))}
            </ul>
          )}

          {tab === 'abs' && (
            <div className="space-y-4">
              <ol className="space-y-3">
                {SIX_PACK_PATH.map((s, i) => (
                  <motion.li key={s.step} variants={listItem} className="flex gap-3">
                    <span className="tnum grid size-7 shrink-0 place-items-center rounded-full bg-accent-soft font-display text-[12px] font-bold text-accent">
                      {i + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-fg">{s.step}</p>
                      <p className="mt-0.5 text-[13px] leading-snug text-muted">{s.body}</p>
                    </div>
                  </motion.li>
                ))}
              </ol>
              <div className="space-y-2.5 border-t border-line pt-4">
                {PRINCIPLES.map((p) => (
                  <motion.div key={p.title} variants={listItem}>
                    <p className="flex flex-wrap items-center gap-2 text-[13.5px] font-semibold text-fg">
                      <Check size={14} className="text-success" />
                      {p.title}
                      <Chip>{p.label}</Chip>
                    </p>
                    <p className="mt-0.5 pl-[22px] text-[12.5px] leading-snug text-muted">{p.body}</p>
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </motion.div>

        <p className="mt-4 border-t border-line pt-3 text-[11.5px] leading-relaxed text-faint">
          General guidance for a healthy adult, not medical advice. If a doctor has given you a diet or targets, follow
          those first.
        </p>
      </Card>
    </section>
  );
}
