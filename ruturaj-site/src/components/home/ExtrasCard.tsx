import { Card, Chip, PriorityPill, SectionTitle } from '@/components/ui/primitives';
import { useAppState, useUpdateState } from '@/hooks/useAppState';
import { formatHM } from '@/engine/schedule';
import { tickExtra, type ExtraItem } from '@/engine/extras';
import { missedIds, setMissed } from '@/engine/missed';
import { amazonItem } from '@/engine/amazon';
import type { TodayWork } from '@/engine/today-items';
import { designTopic } from '@/data/system-design';
import { AMAZON_LP } from '@/data/amazon';
import { ItemRow } from '@/components/amazon/ItemRow';
import { MissionCard } from './MissionCard';

function rationaleFor(e: ExtraItem): string {
  if (e.kind === 'design') {
    const t = designTopic(e.id);
    return t ? `${t.why} Cover: ${t.covers.join(' · ')}. Watch links are in Sheets, System design.` : e.reason;
  }
  const s = AMAZON_LP.find((x) => x.id === e.id);
  return s ? `Suggested story: ${s.s}. It shows ${s.p.join(', ')}. Write it in STAR form, then say it aloud once without notes.` : e.reason;
}

const minutesOf = (xs: ExtraItem[]) => formatHM(xs.reduce((n, e) => n + e.minutes, 0));

function Section({ title, items, children }: { title: string; items: ExtraItem[]; children: React.ReactNode }) {
  if (items.length === 0) return null;
  return (
    <section>
      <SectionTitle action={<span className="tnum text-[11px] text-faint">{minutesOf(items)} planned</span>}>{title}</SectionTitle>
      <div className="space-y-2.5">{children}</div>
    </section>
  );
}

/**
 * The day's work beyond the two courses: the DSA sheet's problems (with the
 * outcome chooser and its cold re-solves), the system design topic and, from
 * January, Sunday's STAR stories. Each tick lands on the same record its
 * Sheets tab keeps, and in today's score.
 */
export function ExtrasCard({ work, date }: { work: TodayWork; date: string }) {
  const state = useAppState();
  const update = useUpdateState();
  if (work.extras.length === 0) return null;
  const completed = new Set(state.days[date]?.completed ?? []);
  const sheet = work.extras.filter((e) => e.kind === 'sheet');
  const design = work.extras.filter((e) => e.kind === 'design');
  const stories = work.extras.filter((e) => e.kind === 'story');
  const ticked = (e: ExtraItem) => completed.has(e.id) || e.done;
  const crossed = missedIds(state, date);
  const miss = (id: string, next: boolean) => update((d) => setMissed(d, date, id, next, work.plannedIds));

  return (
    <div className="space-y-6">
      <Section title="DSA sheet today" items={sheet}>
        {sheet.map((e) => {
          const item = amazonItem(e.key ?? '');
          if (!item) return null;
          return (
            <Card key={e.id} className="p-1">
              <ItemRow
                item={item}
                tier={item.tier}
                minutes={e.minutes}
                reason={e.reason}
                revision={e.revision}
                date={date}
                compact
                missed={crossed.has(e.id)}
                onMiss={(v) => miss(e.id, v)}
              />
            </Card>
          );
        })}
      </Section>
      {[
        { title: 'System design today', items: design },
        { title: 'Stories tonight', items: stories },
      ].map(({ title, items }) => (
        <Section key={title} title={title} items={items}>
          {items.map((e, i) => {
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
                checked={ticked(e)}
                onToggle={(v) => update((d) => {
                  tickExtra(d, e, v, date, work.plannedIds);
                  if (v) setMissed(d, date, e.id, false, work.plannedIds);
                })}
                missed={crossed.has(e.id)}
                onMiss={(v) => miss(e.id, v)}
              />
            );
          })}
        </Section>
      ))}
    </div>
  );
}
