import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';

/** A progress ring that draws itself on mount, so the number lands with weight. */
export function ProgressRing({
  value,
  size = 150,
  stroke = 8,
  tone = 'var(--color-accent)',
  track = 'var(--color-line)',
  children,
}: {
  /** 0–100. */
  value: number;
  size?: number;
  stroke?: number;
  tone?: string;
  /** The unfilled ring; pass a translucent white on a dark surface. */
  track?: string;
  children?: ReactNode;
}) {
  const reduce = useReducedMotion();
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, value));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true" focusable="false">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={track} strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={tone}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: reduce ? offset : circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: reduce ? 0 : 1.1, ease: [0.16, 1, 0.3, 1], delay: reduce ? 0 : 0.15 }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}
