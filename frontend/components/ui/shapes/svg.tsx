import type { ReactNode } from "react";

/**
 * Shared wrapper for decorative shapes: hidden from assistive tech, never focusable,
 * and drawn in `currentColor` so a shape turns white on black surfaces.
 * All shapes in this folder are simple geometry drawn for this project.
 */
export type ShapeProps = { className?: string };

export function Svg({
  viewBox,
  className,
  children,
  stretch = false,
}: {
  viewBox: string;
  className?: string;
  children: ReactNode;
  /** Fill the box instead of keeping the aspect ratio (for grids used as backgrounds). */
  stretch?: boolean;
}) {
  return (
    <svg
      viewBox={viewBox}
      className={className}
      preserveAspectRatio={stretch ? "none" : undefined}
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

/** Polygon points for a star with `points` tips, outer radius 50 and the given inner radius, centred on 50,50. */
export function starPoints(points: number, inner: number, outer = 50) {
  const pts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI * i) / points - Math.PI / 2;
    pts.push(`${(50 + r * Math.cos(a)).toFixed(2)},${(50 + r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(" ");
}
