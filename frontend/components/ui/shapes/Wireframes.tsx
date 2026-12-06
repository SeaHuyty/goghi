import { Svg, type ShapeProps } from "./svg";

const line = { fill: "none", stroke: "currentColor", vectorEffect: "non-scaling-stroke" as const };

/** Wireframe globe: an outline, meridians as ellipses, parallels as flattened ellipses. */
export function WireGlobe({ className, strokeWidth = 1.5 }: ShapeProps & { strokeWidth?: number }) {
  const meridians = [12, 26, 38];
  const parallels = [-30, -15, 0, 15, 30];
  return (
    <Svg viewBox="0 0 100 100" className={className}>
      <g {...line} strokeWidth={strokeWidth}>
        <circle cx="50" cy="50" r="46" />
        <line x1="50" y1="4" x2="50" y2="96" />
        {meridians.map((rx) => (
          <ellipse key={rx} cx="50" cy="50" rx={rx} ry="46" />
        ))}
        {parallels.map((dy) => {
          const rx = Math.sqrt(46 * 46 - dy * dy);
          return <ellipse key={dy} cx="50" cy={50 + dy} rx={rx.toFixed(2)} ry={(rx * 0.16).toFixed(2)} />;
        })}
      </g>
    </Svg>
  );
}

/** A floor grid receding to a vanishing point (synthwave-style). */
export function PerspectiveGrid({ className, strokeWidth = 1.2 }: ShapeProps & { strokeWidth?: number }) {
  // Horizontal lines get closer together towards the horizon (y = 0).
  const rows = [0, 3, 7, 12, 19, 28, 40, 56, 76, 100];
  const cols = 14;
  return (
    <Svg viewBox="0 0 200 100" className={className} stretch>
      <g {...line} strokeWidth={strokeWidth}>
        {rows.map((y) => (
          <line key={y} x1="0" y1={y} x2="200" y2={y} />
        ))}
        {Array.from({ length: cols + 1 }, (_, i) => {
          const xBottom = -100 + (400 / cols) * i;
          return <line key={i} x1="100" y1="0" x2={xBottom.toFixed(2)} y2="100" />;
        })}
      </g>
    </Svg>
  );
}

/** Square tunnel: nested squares with corner lines, looking down a corridor. */
export function Tunnel({ className, strokeWidth = 1.5 }: ShapeProps & { strokeWidth?: number }) {
  const insets = [2, 14, 24, 32, 38, 42];
  return (
    <Svg viewBox="0 0 100 100" className={className}>
      <g {...line} strokeWidth={strokeWidth}>
        {insets.map((d) => (
          <rect key={d} x={d} y={d} width={100 - 2 * d} height={100 - 2 * d} />
        ))}
        <path d="M2 2 42 42M98 2 58 42M2 98 42 58M98 98 58 58" />
      </g>
    </Svg>
  );
}

/** Concentric circles, optionally with a solid core. */
export function Rings({ className, count = 5, core = true }: ShapeProps & { count?: number; core?: boolean }) {
  return (
    <Svg viewBox="0 0 100 100" className={className}>
      <g {...line} strokeWidth="1.8">
        {Array.from({ length: count }, (_, i) => (
          <circle key={i} cx="50" cy="50" r={48 - i * (40 / count)} />
        ))}
      </g>
      {core && <circle cx="50" cy="50" r="7" fill="currentColor" />}
    </Svg>
  );
}

/** Archimedean spiral drawn as a single path. */
export function Spiral({ className, turns = 5, strokeWidth = 3 }: ShapeProps & { turns?: number; strokeWidth?: number }) {
  const steps = turns * 40;
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * turns * 2 * Math.PI;
    const r = (46 * i) / steps;
    d += `${i === 0 ? "M" : "L"}${(50 + r * Math.cos(t)).toFixed(2)} ${(50 + r * Math.sin(t)).toFixed(2)}`;
  }
  return (
    <Svg viewBox="0 0 100 100" className={className}>
      <path d={d} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
    </Svg>
  );
}

/** Stacked flat rings, like a coil seen from the side. */
export function Coil({ className, count = 7 }: ShapeProps & { count?: number }) {
  return (
    <Svg viewBox="0 0 100 100" className={className}>
      <g {...line} strokeWidth="1.8">
        {Array.from({ length: count }, (_, i) => (
          <ellipse key={i} cx="50" cy={18 + (i * 64) / (count - 1)} rx="46" ry="12" />
        ))}
      </g>
    </Svg>
  );
}
