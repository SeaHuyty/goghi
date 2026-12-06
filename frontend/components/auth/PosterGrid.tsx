"use client";

import { motion, useReducedMotion, useTime, useTransform, type MotionValue } from "motion/react";

const ROWS = 9;
const COLS = 16;
const PERIOD = 3600; // ms for one row to travel from the horizon to the bottom edge

/**
 * Floor grid receding to a vanishing point at the top centre. The cross lines travel
 * towards the viewer and speed up as they come closer, so the floor seems to scroll.
 * Static with reduced motion.
 */
export function PosterGrid({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  const time = useTime();
  return (
    <svg viewBox="0 0 200 100" preserveAspectRatio="none" className={className} aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="1.2" vectorEffect="non-scaling-stroke">
        <line x1="0" y1="0.5" x2="200" y2="0.5" />
        {Array.from({ length: COLS + 1 }, (_, i) => (
          <line key={i} x1="100" y1="0" x2={(-150 + (500 / COLS) * i).toFixed(2)} y2="100" />
        ))}
        {Array.from({ length: ROWS }, (_, i) => (
          <Row key={i} time={time} offset={i / ROWS} still={!!reduce} />
        ))}
      </g>
    </svg>
  );
}

function Row({ time, offset, still }: { time: MotionValue<number>; offset: number; still: boolean }) {
  const y = useTransform(time, (t) => {
    const f = still ? offset : (offset + t / PERIOD / ROWS) % 1;
    return 100 * f * f;
  });
  return <motion.line x1="0" x2="200" y1={y} y2={y} />;
}
