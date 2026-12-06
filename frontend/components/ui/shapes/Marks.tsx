import { starPoints, Svg, type ShapeProps } from "./svg";

/** Chunky asterisk made of rounded bars. */
export function Asterisk({ className, arms = 4 }: ShapeProps & { arms?: 3 | 4 | 6 }) {
  const step = 180 / arms;
  return (
    <Svg viewBox="0 0 100 100" className={className}>
      {Array.from({ length: arms }, (_, i) => (
        <rect key={i} x="40" y="2" width="20" height="96" rx="10" fill="currentColor" transform={`rotate(${i * step} 50 50)`} />
      ))}
    </Svg>
  );
}

/** Solid star / starburst. 4 points = sharp compass star, 8 = burst, 16+ = seal. */
export function Starburst({ className, points = 8, inner = 22 }: ShapeProps & { points?: number; inner?: number }) {
  return (
    <Svg viewBox="0 0 100 100" className={className}>
      <polygon points={starPoints(points, inner)} fill="currentColor" />
    </Svg>
  );
}

/** Four-point sparkle with concave sides. */
export function Sparkle({ className, outline = false }: ShapeProps & { outline?: boolean }) {
  return (
    <Svg viewBox="-3 -3 106 106" className={className}>
      <path
        d="M50 0 C53 34 66 47 100 50 C66 53 53 66 50 100 C47 66 34 53 0 50 C34 47 47 34 50 0Z"
        fill={outline ? "none" : "currentColor"}
        stroke={outline ? "currentColor" : "none"}
        strokeWidth={outline ? 4 : 0}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Thin-ray sunburst: lines radiating from the centre. */
export function Rays({ className, count = 24 }: ShapeProps & { count?: number }) {
  return (
    <Svg viewBox="0 0 100 100" className={className}>
      <g stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
        {Array.from({ length: count }, (_, i) => {
          const a = (2 * Math.PI * i) / count;
          return (
            <line
              key={i}
              x1={(50 + 14 * Math.cos(a)).toFixed(2)}
              y1={(50 + 14 * Math.sin(a)).toFixed(2)}
              x2={(50 + 48 * Math.cos(a)).toFixed(2)}
              y2={(50 + 48 * Math.sin(a)).toFixed(2)}
            />
          );
        })}
      </g>
      <circle cx="50" cy="50" r="8" fill="currentColor" />
    </Svg>
  );
}

/** Circle with a plus/cross mark, like a target or close button. */
export function CrossCircle({ className }: ShapeProps) {
  return (
    <Svg viewBox="0 0 100 100" className={className}>
      <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="6" />
      <path d="M30 30 70 70M70 30 30 70" stroke="currentColor" strokeWidth="6" strokeLinecap="square" />
    </Svg>
  );
}
