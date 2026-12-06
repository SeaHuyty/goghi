"use client";

import { motion, useReducedMotion, useTime, useTransform, type MotionValue } from "motion/react";

const R = 46;
const MERIDIANS = 6;
const PERIOD = 14000; // ms for one full turn
const PARALLELS = [-32, -16, 0, 16, 32];

/**
 * Wireframe globe that really turns: each meridian is an ellipse whose width follows
 * |sin(longitude)| as the longitude advances with time. Static with reduced motion.
 */
export function SpinGlobe({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  const time = useTime();
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="1.4" vectorEffect="non-scaling-stroke">
        <circle cx="50" cy="50" r={R} />
        {PARALLELS.map((dy) => {
          const rx = Math.sqrt(R * R - dy * dy);
          return <ellipse key={dy} cx="50" cy={50 + dy} rx={rx.toFixed(2)} ry={(rx * 0.18).toFixed(2)} />;
        })}
        {Array.from({ length: MERIDIANS }, (_, i) => (
          <Meridian key={i} time={time} offset={(Math.PI * i) / MERIDIANS} still={!!reduce} />
        ))}
      </g>
    </svg>
  );
}

function Meridian({ time, offset, still }: { time: MotionValue<number>; offset: number; still: boolean }) {
  const rx = useTransform(time, (t) => {
    const phase = still ? offset + 0.3 : offset + (t / PERIOD) * Math.PI * 2;
    return Math.max(0.01, R * Math.abs(Math.sin(phase)));
  });
  return <motion.ellipse cx="50" cy="50" ry={R} rx={rx} />;
}
