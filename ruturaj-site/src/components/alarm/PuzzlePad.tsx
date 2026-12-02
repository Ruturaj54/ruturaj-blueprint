import { useState } from 'react';
import { motion, useAnimationControls, useReducedMotion } from 'framer-motion';
import { Delete, CornerDownLeft } from 'lucide-react';
import { makePuzzle, type Puzzle } from '@/engine/alarm';
import { spring } from '@/lib/motion';
import { cn } from '@/lib/cn';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'] as const;

/**
 * The sums that stop the ring: big keys a sleepy thumb can hit, one sum at a
 * time. A wrong answer gets a new sum, never a pass; `need` right answers in
 * total and the ring stops.
 */
export function PuzzlePad({ need, onSolved }: { need: number; onSolved: () => void }) {
  const reduce = useReducedMotion();
  const shake = useAnimationControls();
  const [puzzle, setPuzzle] = useState<Puzzle>(() => makePuzzle());
  const [entry, setEntry] = useState('');
  const [done, setDone] = useState(0);
  const [miss, setMiss] = useState(false);

  const submit = () => {
    if (!entry) return;
    if (Number(entry) === puzzle.answer) {
      const next = done + 1;
      setDone(next);
      setMiss(false);
      setEntry('');
      if (next >= need) onSolved();
      else setPuzzle(makePuzzle());
      return;
    }
    setMiss(true);
    setEntry('');
    setPuzzle(makePuzzle());
    if (!reduce) void shake.start({ x: [0, -10, 10, -6, 6, 0], transition: { duration: 0.35 } });
  };

  const press = (key: (typeof KEYS)[number]) => {
    if (key === 'ok') return submit();
    if (key === 'del') return setEntry((e) => e.slice(0, -1));
    setEntry((e) => (e.length >= 4 ? e : e + key));
  };

  return (
    <div className="mx-auto w-full max-w-[360px]">
      <div className="flex justify-center gap-2" aria-label={`${done} of ${need} solved`}>
        {Array.from({ length: need }, (_, i) => (
          <motion.span
            key={i}
            animate={{ scale: i < done ? 1 : 0.8, opacity: i < done ? 1 : 0.45 }}
            transition={spring}
            className={cn('h-2.5 w-2.5 rounded-full', i < done ? 'bg-[#7FE3D2]' : 'bg-white/50')}
          />
        ))}
      </div>
      <motion.div animate={shake} className="mt-4 rounded-[18px] bg-white/10 px-4 py-5 text-center ring-1 ring-white/15">
        <p className="tnum font-display text-[40px] font-extrabold leading-none text-white">{puzzle.text}</p>
        <p className="tnum mt-3 min-h-[44px] font-mono text-[34px] leading-none text-white/90" aria-live="polite">
          = {entry || <span className="text-white/35">?</span>}
        </p>
        <p className="mt-2 min-h-[18px] text-[13px] text-[#FBBF24]">{miss ? 'Not that one. Here is a new sum.' : ''}</p>
      </motion.div>
      <div className="mt-4 grid grid-cols-3 gap-2.5">
        {KEYS.map((key) => (
          <motion.button
            key={key}
            type="button"
            onClick={() => press(key)}
            whileTap={reduce ? undefined : { scale: 0.92 }}
            transition={spring}
            aria-label={key === 'del' ? 'Delete' : key === 'ok' ? 'Check the answer' : key}
            className={cn(
              'tnum flex h-[60px] items-center justify-center rounded-[16px] text-[24px] font-semibold',
              key === 'ok' ? 'bg-[#7FE3D2] text-[#0B1F1C]' : 'bg-white/12 text-white ring-1 ring-white/15',
            )}
          >
            {key === 'del' ? <Delete size={22} /> : key === 'ok' ? <CornerDownLeft size={22} /> : key}
          </motion.button>
        ))}
      </div>
    </div>
  );
}
