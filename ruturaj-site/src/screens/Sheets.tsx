import { useState } from 'react';
import { motion } from 'framer-motion';
import { ListChecks } from 'lucide-react';
import { Card } from '@/components/ui/primitives';
import { Segmented } from '@/components/ui/controls';
import { listContainer } from '@/lib/motion';
import { DsaSheet } from '@/components/sheets/DsaSheet';
import { DesignList } from '@/components/amazon/DesignList';
import { LpList } from '@/components/amazon/LpList';

type Tab = 'dsa' | 'design' | 'stories';

const TABS: ReadonlyArray<{ id: Tab; label: string }> = [
  { id: 'dsa', label: 'DSA sheet' },
  { id: 'design', label: 'System design' },
  { id: 'stories', label: 'Stories' },
];

/**
 * His sheets: the DSA problems and the system design topics that My Day
 * plans every day, and the STAR stories that start in January. Surprise prep
 * itself is paused; its logs are the records these sheets tick.
 */
export function Sheets() {
  const [tab, setTab] = useState<Tab>('dsa');
  return (
    <motion.div variants={listContainer} initial="hidden" animate="show" className="space-y-5">
      <Card tone="accent">
        <p className="flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[0.12em] text-accent">
          <ListChecks size={13} /> Your sheets
        </p>
        <p className="mt-1.5 text-[13.5px] leading-snug text-fg">
          The DSA sheet gets 45 minutes after Java DSA every weeknight and a timed hour on Sunday. System design gets two
          hours on Saturday, and 45 minutes after block 1 every weekday once Apna is done. My Day lists each day&rsquo;s
          share; tick it there or here.
        </p>
      </Card>
      <Segmented value={tab} options={TABS} onChange={setTab} layoutId="sheets-tabs" />
      <motion.div key={tab} variants={listContainer} initial="hidden" animate="show">
        {tab === 'dsa' && <DsaSheet />}
        {tab === 'design' && <DesignList />}
        {tab === 'stories' && <LpList />}
      </motion.div>
    </motion.div>
  );
}
