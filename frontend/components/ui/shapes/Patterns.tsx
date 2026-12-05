import { Svg, type ShapeProps } from "./svg";

/** Grid of dots. With `fade`, dots shrink from left to right like a halftone. */
export function DotGrid({ className, cols = 6, rows = 4, fade = false }: ShapeProps & { cols?: number; rows?: number; fade?: boolean }) {
  const gap = 10;
  return (
    <Svg viewBox={`0 0 ${cols * gap} ${rows * gap}`} className={className}>
      {Array.from({ length: rows * cols }, (_, i) => {
        const c = i % cols;
        const r = Math.floor(i / cols);
        const size = fade ? 3.6 * (1 - c / (cols + 1)) + 0.6 : 3;
        return <circle key={i} cx={c * gap + gap / 2} cy={r * gap + gap / 2} r={size.toFixed(2)} fill="currentColor" />;
      })}
    </Svg>
  );
}

/** Block of diagonal stripes. */
export function Stripes({ className, count = 7 }: ShapeProps & { count?: number }) {
  const w = 100 / count;
  return (
    <Svg viewBox="0 0 100 100" className={className}>
      {/* the svg viewport clips the overflow, so no clipPath (and no duplicate ids) is needed */}
      <g fill="currentColor">
        {Array.from({ length: count * 2 + 1 }, (_, i) => (
          <polygon
            key={i}
            points={`${i * w - 100},100 ${i * w - 100 + w / 2},100 ${i * w + w / 2},0 ${i * w},0`}
          />
        ))}
      </g>
    </Svg>
  );
}

/** Row of chevrons pointing right, like a direction strip. */
export function Chevrons({ className, count = 6 }: ShapeProps & { count?: number }) {
  return (
    <Svg viewBox={`0 0 ${count * 20} 20`} className={className}>
      {Array.from({ length: count }, (_, i) => (
        <polygon key={i} points={`${i * 20},0 ${i * 20 + 9},0 ${i * 20 + 19},10 ${i * 20 + 9},20 ${i * 20},20 ${i * 20 + 10},10`} fill="currentColor" />
      ))}
    </Svg>
  );
}

/** Decorative barcode. Bar widths come from the seed so the same seed always gives the same code. */
export function Barcode({ className, seed = "goghi", bars = 28 }: ShapeProps & { seed?: string; bars?: number }) {
  let h = 7;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const rects: { x: number; w: number }[] = [];
  let x = 0;
  for (let i = 0; i < bars; i++) {
    h = (h * 1103515245 + 12345) >>> 0;
    const w = 1 + ((h >>> 16) % 3);
    rects.push({ x, w });
    x += w + 1 + ((h >>> 8) % 2);
  }
  return (
    <Svg viewBox={`0 0 ${x} 20`} className={className}>
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y="0" width={r.w} height="20" fill="currentColor" />
      ))}
    </Svg>
  );
}

/** Stack of horizontal bars getting thinner, a "speed lines" block. */
export function SpeedLines({ className, count = 6 }: ShapeProps & { count?: number }) {
  return (
    <Svg viewBox="0 0 100 60" className={className}>
      {Array.from({ length: count }, (_, i) => {
        const hgt = 6 - i * (5 / count);
        const y = i * (60 / count);
        return <rect key={i} x="0" y={y.toFixed(2)} width="100" height={hgt.toFixed(2)} fill="currentColor" />;
      })}
    </Svg>
  );
}
