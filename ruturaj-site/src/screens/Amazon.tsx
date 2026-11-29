import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { PauseCircle } from 'lucide-react';
import { useAppState, useUpdateState } from '@/hooks/useAppState';
import { programInfo, reactivateAmazonPhase } from '@/engine/program';
import { Banner } from '@/components/ui/controls';
import { Button } from '@/components/ui/primitives';
import { buildAmazonDay } from '@/engine/amazon-plan';
import { amazonSummary } from '@/engine/amazon-stats';
import { Card, SectionTitle } from '@/components/ui/primitives';
import { listContainer } from '@/lib/motion';
import { AmazonHeader } from '@/components/amazon/AmazonHeader';
import { AmazonStatusCard } from '@/components/amazon/AmazonStatusCard';
import { WindowCard } from '@/components/amazon/WindowCard';
import { AmazonSet } from '@/components/amazon/AmazonSet';
import { EvidenceCard } from '@/components/amazon/EvidenceCard';
import { AmazonTabs } from '@/components/amazon/AmazonTabs';

/**
 * Surprise Prep (the Amazon SDE-1 tracker, studied before any call arrives):
 * window, today's set, evidence, the status of the call, then the reference
 * tabs. Everything is composed from components/amazon so this file stays a
 * layout.
 */
export function Amazon({ navigate }: { navigate: (id: string) => void }) {
  const state = useAppState();
  const update = useUpdateState();
  const paused = programInfo(state).amazonPaused;
  const plan = useMemo(() => buildAmazonDay(state), [state]);
  const summary = useMemo(() => amazonSummary(state), [state]);

  return (
    <motion.div variants={listContainer} initial="hidden" animate="show" className="space-y-7">
      {paused && (
        <Banner tone="amazon" icon={<PauseCircle size={15} className="text-amazon" />}>
          <p className="font-medium text-fg">Paused while the courses come first.</p>
          <p className="mt-1 text-muted">
            Everything below is kept exactly as you left it. Browse it any time; when the courses are done or the
            interview call comes, resume and it becomes the daily plan again.
          </p>
          <Button variant="amazon" size="sm" className="mt-2.5" onClick={() => update((d) => reactivateAmazonPhase(d))}>
            Resume surprise prep
          </Button>
        </Banner>
      )}
      <AmazonHeader />

      <section>
        <SectionTitle>Today</SectionTitle>
        <Card>
          <AmazonSet plan={plan} navigate={navigate} />
        </Card>
      </section>

      <section>
        <SectionTitle>The window</SectionTitle>
        <WindowCard plan={plan} />
      </section>

      <section>
        <SectionTitle>Evidence</SectionTitle>
        <EvidenceCard summary={summary} />
      </section>

      <section>
        <SectionTitle>The surprise call</SectionTitle>
        <AmazonStatusCard />
      </section>

      <div>
        <SectionTitle>Reference</SectionTitle>
        <AmazonTabs />
      </div>
    </motion.div>
  );
}
