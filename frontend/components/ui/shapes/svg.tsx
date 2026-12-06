import type { ReactNode } from "react";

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

export function starPoints(points: number, inner: number, outer = 50) {
  const pts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI * i) / points - Math.PI / 2;
    pts.push(`${(50 + r * Math.cos(a)).toFixed(2)},${(50 + r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(" ");
}
