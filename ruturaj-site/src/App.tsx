import { motion, useReducedMotion } from 'framer-motion';
import { lazy, Suspense, useEffect, type ReactElement } from 'react';
import { useRoute } from '@/lib/router';
import { Shell } from '@/components/Shell';
import { PraiseModal } from '@/components/PraiseModal';
import { useDaySnapshot } from '@/hooks/useDaySnapshot';
import { useInitialSync } from '@/hooks/useAppState';
import { useTheme } from '@/hooks/useTheme';
import { RefreshCw } from 'lucide-react';
import { screenIn } from '@/lib/motion';
import { LEGACY_ROUTES } from '@/nav';
import { MyDay } from '@/screens/MyDay';
import { Focus } from '@/screens/Focus';
import { AlarmOverlay } from '@/components/alarm/AlarmOverlay';
import { useStudyBell } from '@/hooks/useStudyBell';
import { useOneOffs } from '@/hooks/useOneOffs';

// My Day and Focus come with the first load; every other screen loads on its
// own (5 Dec 2026: Roadmap, Sheets and Fitness too, for a lighter first open),
// fetched in the background right after the first paint so opening one later
// is still instant.
const loadRoadmap = () => import('@/screens/Roadmap').then((m) => ({ default: m.Roadmap }));
const loadSheets = () => import('@/screens/Sheets').then((m) => ({ default: m.Sheets }));
const loadFitness = () => import('@/screens/Fitness').then((m) => ({ default: m.Fitness }));
const loadAmazon = () => import('@/screens/Amazon').then((m) => ({ default: m.Amazon }));
const loadProjects = () => import('@/screens/Projects').then((m) => ({ default: m.Projects }));
const loadProgress = () => import('@/screens/Progress').then((m) => ({ default: m.Progress }));
const loadSettings = () => import('@/screens/Settings').then((m) => ({ default: m.Settings }));
const loadAlarm = () => import('@/screens/Alarm').then((m) => ({ default: m.Alarm }));
const Roadmap = lazy(loadRoadmap);
const Sheets = lazy(loadSheets);
const Fitness = lazy(loadFitness);
const Amazon = lazy(loadAmazon);
const Projects = lazy(loadProjects);
const Progress = lazy(loadProgress);
const Settings = lazy(loadSettings);
const Alarm = lazy(loadAlarm);

/** Route ids match the nav ids in src/nav.ts. An unknown hash falls back to My Day. */
function screenFor(route: string, navigate: (id: string) => void): ReactElement {
  const screens: Record<string, () => ReactElement> = {
    home: () => <MyDay navigate={navigate} />,
    prep: () => <Amazon navigate={navigate} />,
    roadmap: () => <Roadmap navigate={navigate} />,
    sheets: () => <Sheets />,
    projects: () => <Projects />,
    fitness: () => <Fitness />,
    progress: () => <Progress navigate={navigate} />,
    settings: () => <Settings />,
    focus: () => <Focus navigate={navigate} />,
    alarm: () => <Alarm />,
  };
  return (screens[route] ?? screens.home!)();
}

/** While the first pull runs on a phone: the shape of My Day, breathing, instead of a bare spinner. */
function SyncSkeleton({ label = 'Syncing your progress from the server' }: { label?: string }) {
  const reduce = useReducedMotion();
  return (
    <div className="space-y-4" aria-busy="true">
      <p className="inline-flex items-center gap-2 text-[13px] text-muted">
        <RefreshCw size={14} className="animate-spin" />
        {label}
      </p>
      {[148, 104, 196, 120].map((height, i) => (
        <motion.div
          key={height}
          className="rounded-[16px] border border-line bg-surface shadow-card"
          style={{ height }}
          animate={reduce ? undefined : { opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.12, ease: 'easeInOut' }}
        />
      ))}
    </div>
  );
}

export function App() {
  const [rawRoute, navigate] = useRoute();
  const route = LEGACY_ROUTES[rawRoute] ?? rawRoute;
  const ready = useInitialSync();
  const reduce = useReducedMotion();
  useTheme();
  useDaySnapshot();
  useStudyBell();
  useOneOffs(ready);

  // Warm the lazy screens once the first screen is up.
  useEffect(() => {
    const warm = () => void Promise.all([loadRoadmap(), loadSheets(), loadFitness(), loadAlarm(), loadSettings(), loadProgress(), loadProjects(), loadAmazon()]);
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(warm);
    else setTimeout(warm, 1200);
  }, []);

  // Old bookmarks and mail links land on the new destination.
  useEffect(() => {
    if (LEGACY_ROUTES[rawRoute]) navigate(LEGACY_ROUTES[rawRoute] as string);
  }, [rawRoute, navigate]);

  return (
    <Shell route={route} navigate={navigate}>
      <PraiseModal />
      <AlarmOverlay navigate={navigate} />
      {ready ? (
        // No exit to wait for: the new screen is there the moment it is tapped.
        <motion.div key={route} variants={screenIn} initial={reduce ? false : 'hidden'} animate="show">
          <Suspense fallback={<SyncSkeleton label="Opening" />}>{screenFor(route, navigate)}</Suspense>
        </motion.div>
      ) : (
        <SyncSkeleton />
      )}
    </Shell>
  );
}
