import { motion, useReducedMotion } from 'framer-motion';
import { clockText } from './useFocusClock';

const TICKS = Array.from({ length: 60 }, (_, i) => i);

/**
 * The timer: a watch face of sixty ticks, an arc that fills as the session
 * runs, a knob riding its end, and the time left in the middle. Past the
 * planned time it shows the overtime instead of stopping. While running, a
 * soft halo breathes behind it.
 */
export function FocusRing({ elapsed, total, running, size = 272 }: { elapsed: number; total: number; running: boolean; size?: number }) {
  const reduce = useReducedMotion();
  const stroke = 10;
  const r = (size - stroke) / 2 - 14;
  const c = 2 * Math.PI * r;
  const progress = total > 0 ? Math.min(1, elapsed / total) : 0;
  const over = elapsed > total;
  const angle = progress * 360;
  const center = size / 2;

  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      {running && !reduce && (
        <motion.div
          aria-hidden
          className="absolute inset-6 rounded-full bg-white"
          initial={{ opacity: 0.06, scale: 0.96 }}
          animate={{ opacity: [0.06, 0.13, 0.06], scale: [0.96, 1.03, 0.96] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}
      <svg width={size} height={size} className="absolute inset-0" aria-hidden="true" focusable="false">
        {TICKS.map((i) => {
          const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
          const long = i % 5 === 0;
          const outer = center - 2;
          const inner = outer - (long ? 9 : 5);
          const lit = i / 60 < progress;
          return (
            <line
              key={i}
              x1={center + Math.cos(a) * inner}
              y1={center + Math.sin(a) * inner}
              x2={center + Math.cos(a) * outer}
              y2={center + Math.sin(a) * outer}
              stroke="white"
              strokeOpacity={lit ? 0.85 : long ? 0.32 : 0.16}
              strokeWidth={long ? 2 : 1.25}
              strokeLinecap="round"
            />
          );
        })}
        <g transform={`rotate(-90 ${center} ${center})`}>
          <circle cx={center} cy={center} r={r} fill="none" stroke="rgb(255 255 255 / 0.14)" strokeWidth={stroke} />
          <motion.circle
            cx={center}
            cy={center}
            r={r}
            fill="none"
            stroke={over ? '#FBBF24' : '#FFFFFF'}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={c}
            initial={false}
            animate={{ strokeDashoffset: c - progress * c }}
            transition={{ duration: reduce ? 0 : 0.35, ease: 'linear' }}
          />
        </g>
      </svg>
      {/* The knob rides the end of the arc: a rotation, so it stays on the compositor. */}
      <motion.div
        aria-hidden
        className="absolute inset-0"
        initial={false}
        animate={{ rotate: angle }}
        transition={{ duration: reduce ? 0 : 0.35, ease: 'linear' }}
      >
        <span
          className="absolute left-1/2 size-[18px] -translate-x-1/2 rounded-full border-[3px] border-white bg-[#233a9e] shadow-[0_0_0_4px_rgb(255_255_255/0.15)]"
          style={{ top: center - r - 9 }}
        />
      </motion.div>
      <div className="relative text-center">
        <p className="tnum font-mono text-[54px] font-bold leading-none tracking-tight text-white">
          {over ? `+${clockText(elapsed - total)}` : clockText(total - elapsed)}
        </p>
        <p className="mt-2 text-[12px] uppercase tracking-[0.16em] text-white/65">
          {over ? 'Over the plan' : running ? 'Focus' : elapsed > 0 ? 'Paused' : `${Math.round(total / 60)} min planned`}
        </p>
      </div>
    </div>
  );
}
