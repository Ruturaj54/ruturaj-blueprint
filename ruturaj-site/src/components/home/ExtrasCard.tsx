import { Chip, PriorityPill, SectionTitle } from '@/components/ui/primitives';
import { useAppState, useUpdateState } from '@/hooks/useAppState';
import { formatHM } from '@/engine/schedule';
import { tickExtra, type ExtraItem } from '@/engine/extras';
import type { TodayWork } from '@/engine/today-items';
import { designTopic } from '@/data/system-design';
import { AMAZON_LP } from '@/data/amazon';
import { MissionCard } from './MissionCard';

function rationaleFor(e: ExtraItem): string {
  if (e.kind === 'design') {
    const t = designTopic(e.id);
    return t ? `${t.why} Cover: ${t.covers.join(' · ')}. Watch links are in Surprise Prep, System design.` : e.reason;
  }
  const s = AMAZON_LP.find((x) => x.id === e.id);
  return s ? `Suggested story: ${s.s}. It shows ${s.p.join(', ')}. Write it in STAR form, then say it aloud once without notes.` : e.reason;
}

/**
 * The week's extras on the day they fall: Saturday's system design topics and,
 * from his story start date, Sunday's two STAR stories. Each tick lands on
 * the same record its own tab keeps, and in today's score.
 */
export function ExtrasCard({ work, date }: { work: TodayWork; date: string }) {
  const state = useAppState();
  const update = useUpdateState();
  if (work.extras.length === 0) return null;
  const completed = new Set(state.days[date]?.completed ?? []);
  const kinds = new Set(work.extras.map((e) => e.kind));
  const title = kinds.size > 1 ? 'Extras today' : kinds.has('design') ? 'System design today' : 'Stories tonight';
  const minutes = work.extras.reduce((n, e) => n + e.minutes, 0);

  return (
    <section>
      <SectionTitle action={<span className="tnum text-[11px] text-faint">{formatHM(minutes)} planned</span>}>{title}</SectionTitle>
      <div className="space-y-2.5">
        {work.extras.map((e, i) => {
          const tier = e.kind === 'design' ? designTopic(e.id)?.tier : undefined;
          return (
            <MissionCard
              key={e.id}
              index={i}
              id={e.id}
              title={e.title}
              priority={tier ? <PriorityPill priority={tier} /> : undefined}
              meta={
                <>
                  <Chip tone="amazon">{e.context}</Chip>
                  <Chip>{formatHM(e.minutes)}</Chip>
                </>
              }
              rationale={rationaleFor(e)}
              checked={completed.has(e.id) || e.done}
              onToggle={(v) => update((d) => tickExtra(d, e, v, date, work.plannedIds))}
            />
          );
        })}
      </div>
    </section>
  );
}
