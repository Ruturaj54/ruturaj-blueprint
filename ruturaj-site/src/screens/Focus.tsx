import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X, Play, Pause, Plus, RotateCcw } from 'lucide-react';
import type { AmazonOutcome } from '@/lib/schema';
import { useAppState, useUpdateState } from '@/hooks/useAppState';
import { spring } from '@/lib/motion';
import { todayISO, formatLong } from '@/engine/dates';
import { todayWork } from '@/engine/today-items';
import { setMissed } from '@/engine/missed';
import { focusQueue, focusElapsed, startFocus, pauseFocus, extendFocus, endFocus, completeFocusItem, type FocusItem } from '@/engine/focus';
import { FocusRing } from '@/components/focus/FocusRing';
import { FocusTaskCard } from '@/components/focus/FocusTaskCard';
import { FocusQueue } from '@/components/focus/FocusQueue';
import { FocusDone } from '@/components/focus/FocusDone';
import { useNow, useWakeLock } from '@/components/focus/useFocusClock';

/**
 * Focus mode, full screen: today's tasks one at a time in timetable order, a
 * timer that survives a locked phone, and a finish that logs the task the way
 * its own screen would. Free focus when nothing is planned or all of it is done.
 */
export function Focus({ navigate }: { navigate: (id: string) => void }) {
  const state = useAppState();
  const update = useUpdateState();
  const reduce = useReducedMotion();
  const today = todayISO();
  const [skipped, setSkipped] = useState<string[]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const [free, setFree] = useState(false);

  const queue = focusQueue(state, today);
  const plannedIds = todayWork(state, today).plannedIds;
  const open = queue.filter((i) => !i.done && !i.missed);
  const session = state.focus?.date === today ? state.focus : undefined;
  const byId = (id: string | null | undefined) => (id ? open.find((i) => i.id === id) : undefined);
  const current: FocusItem | null = free
    ? null
    : (byId(picked) ?? byId(session?.itemId) ?? open.find((i) => !skipped.includes(i.id)) ?? open[0] ?? null);
  const freeMode = free || queue.length === 0;
  const allDone = !freeMode && open.length === 0;

  const running = Boolean(session?.startedAt);
  const now = useNow(running);
  useWakeLock(running);
  const onThis = Boolean(session) && (freeMode ? !session?.itemId : session?.itemId === current?.id);
  const total = onThis && session ? session.totalSeconds : (current?.minutes ?? state.settings.deepWorkMinutes) * 60;
  const elapsed = onThis ? focusElapsed(state, now) : 0;
  const focusedToday = state.deepWork.filter((d) => d.date === today).reduce((n, d) => n + d.actualMinutes, 0);

  const label = current?.title ?? 'Free focus';
  const play = () =>
    update((d) => {
      if (d.focus && d.focus.itemId !== current?.id) endFocus(d, Date.now(), 'partial');
      startFocus(d, { date: today, ...(current ? { itemId: current.id } : {}), label, totalSeconds: total }, new Date().toISOString());
    });
  const pause = () => update((d) => pauseFocus(d, Date.now()));
  const plusFive = () => update((d) => extendFocus(d, 300));
  const restart = () => update((d) => void endFocus(d, Date.now(), 'partial'));

  const finish = (outcome?: AmazonOutcome) => {
    if (!current) {
      update((d) => void endFocus(d, Date.now(), 'completed'));
      return;
    }
    update((d) => {
      const minutes = d.focus?.itemId === current.id ? endFocus(d, Date.now(), 'completed') : 0;
      completeFocusItem(d, current, today, plannedIds, { ...(outcome ? { outcome } : {}), ...(minutes ? { minutes } : {}) });
    });
    setPicked(null);
  };
  const miss = () => {
    if (!current) return;
    update((d) => {
      if (d.focus?.itemId === current.id) endFocus(d, Date.now(), 'partial');
      setMissed(d, today, current.id, true, plannedIds);
    });
    setPicked(null);
  };
  const skip = () => {
    if (!current) return;
    update((d) => {
      if (d.focus?.itemId === current.id) endFocus(d, Date.now(), 'partial');
    });
    setSkipped((s) => [...s, current.id]);
    setPicked(null);
  };

  const tap = reduce ? undefined : { scale: 0.92 };

  return (
    <div className="hero-gradient relative min-h-dvh text-white" style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <div className="mx-auto flex min-h-dvh w-full max-w-[560px] flex-col px-4 pb-8">
        <header className="flex h-[60px] shrink-0 items-center gap-3">
          <motion.button
            type="button"
            onClick={() => navigate('home')}
            aria-label="Leave focus"
            whileTap={tap}
            transition={spring}
            className="grid size-[44px] place-items-center rounded-full bg-white/12 ring-1 ring-white/20"
          >
            <X size={19} />
          </motion.button>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/70">Focus</p>
            <p className="truncate text-[13px] text-white/85">{formatLong(today)}</p>
          </div>
          <span className="tnum rounded-full bg-white/12 px-3 py-1.5 text-[12px] text-white/85 ring-1 ring-white/15">{focusedToday} min today</span>
        </header>

        {allDone && !free ? (
          <FocusDone tasks={queue.length} minutes={focusedToday} onBack={() => navigate('home')} onFree={() => setFree(true)} />
        ) : (
          <>
            <div className="flex flex-1 flex-col items-center justify-center py-4">
              <FocusRing elapsed={elapsed} total={total} running={running && onThis} />
              <div className="mt-5 flex items-center gap-4">
                <motion.button
                  type="button"
                  onClick={restart}
                  disabled={!onThis}
                  aria-label="Start this task's timer again"
                  whileTap={tap}
                  transition={spring}
                  className="grid size-[48px] place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/20 disabled:opacity-35"
                >
                  <RotateCcw size={18} />
                </motion.button>
                <motion.button
                  type="button"
                  onClick={running && onThis ? pause : play}
                  aria-label={running && onThis ? 'Pause' : 'Start'}
                  whileTap={reduce ? undefined : { scale: 0.9 }}
                  transition={spring}
                  className="grid size-[76px] place-items-center rounded-full bg-white text-[#1E2969] shadow-[0_10px_30px_rgb(0_0_0/0.25)]"
                >
                  {running && onThis ? <Pause size={30} fill="currentColor" /> : <Play size={30} fill="currentColor" className="translate-x-[2px]" />}
                </motion.button>
                <motion.button
                  type="button"
                  onClick={plusFive}
                  disabled={!onThis}
                  aria-label="Add five minutes"
                  whileTap={tap}
                  transition={spring}
                  className="grid size-[48px] place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/20 disabled:opacity-35"
                >
                  <span className="inline-flex items-center text-[13px] font-semibold">
                    <Plus size={14} />5
                  </span>
                </motion.button>
              </div>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={current?.id ?? 'free'}
                initial={reduce ? { opacity: 0 } : { opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, x: -40 }}
                transition={spring}
              >
                {current ? (
                  <FocusTaskCard item={current} onFinish={finish} onSkip={skip} canSkip={open.length > 1} onMiss={miss} />
                ) : (
                  <FreeCard onFinish={() => finish()} hasSession={onThis} />
                )}
              </motion.div>
            </AnimatePresence>

            {!freeMode && (
              <div className="mt-5">
                <FocusQueue items={queue} currentId={current?.id ?? null} onPick={setPicked} />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function FreeCard({ onFinish, hasSession }: { onFinish: () => void; hasSession: boolean }) {
  const reduce = useReducedMotion();
  return (
    <div className="rounded-[22px] bg-white/10 p-4 ring-1 ring-white/15 sm:p-5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/70">Free focus</p>
      <h2 className="mt-2 font-display text-[21px] font-extrabold leading-snug">Nothing planned left. Pick one thing and go.</h2>
      <p className="mt-1.5 text-[13px] leading-relaxed text-white/75">A problem from the mistakes notebook, a module ahead of plan, or the startup task you keep postponing.</p>
      <motion.button
        type="button"
        onClick={onFinish}
        disabled={!hasSession}
        whileTap={reduce ? undefined : { scale: 0.96 }}
        transition={spring}
        className="mt-4 inline-flex min-h-[50px] w-full items-center justify-center rounded-[14px] bg-white text-[15px] font-semibold text-[#1E2969] disabled:opacity-40"
      >
        Log this session
      </motion.button>
    </div>
  );
}
