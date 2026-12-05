// Decorative retro shapes, drawn for this project (no external assets).
type P = { className?: string; fill?: string };
const common = { "aria-hidden": true, stroke: "#111", strokeWidth: 5, strokeLinejoin: "round" as const };

function burst(points: number, inner: number) {
  const pts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? 48 : inner;
    const a = (Math.PI * i) / points - Math.PI / 2;
    pts.push(`${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(" ");
}

/** Spiky price-tag star. */
export const Starburst = ({ className, fill = "var(--yellow)" }: P) => (
  <svg viewBox="-4 -4 108 108" className={className} {...common}>
    <polygon points={burst(12, 36)} fill={fill} />
  </svg>
);

/** Soft scalloped badge. */
export const Badge = ({ className, fill = "var(--pink)" }: P) => (
  <svg viewBox="-4 -4 108 108" className={className} {...common}>
    <polygon points={burst(16, 42)} fill={fill} />
  </svg>
);

/** Four-point sparkle. */
export const Sparkle = ({ className, fill = "var(--white)" }: P) => (
  <svg viewBox="-4 -4 108 108" className={className} {...common}>
    <path d="M50 2 C54 34 66 46 98 50 C66 54 54 66 50 98 C46 66 34 54 2 50 C34 46 46 34 50 2Z" fill={fill} />
  </svg>
);

/** Chunky asterisk. */
export const Asterisk = ({ className, fill = "var(--ink)" }: P) => (
  <svg viewBox="0 0 100 100" className={className} aria-hidden>
    {[0, 45, 90, 135].map((r) => (
      <rect key={r} x="41" y="4" width="18" height="92" rx="9" fill={fill} transform={`rotate(${r} 50 50)`} />
    ))}
  </svg>
);

/** Four-petal flower. */
export const Flower = ({ className, fill = "var(--mint)" }: P) => (
  <svg viewBox="-4 -4 108 108" className={className} {...common}>
    <path
      d="M50 50 C20 50 4 34 4 22 A18 18 0 0 1 22 4 C34 4 50 20 50 50 C50 20 66 4 78 4 A18 18 0 0 1 96 22 C96 34 80 50 50 50 C80 50 96 66 96 78 A18 18 0 0 1 78 96 C66 96 50 80 50 50 C50 80 34 96 22 96 A18 18 0 0 1 4 78 C4 66 20 50 50 50Z"
      fill={fill}
    />
  </svg>
);

/** Googly eyes that sit on top of things. */
export const Eyes = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 120 70" className={className} aria-hidden>
    {[32, 88].map((cx) => (
      <g key={cx}>
        <ellipse cx={cx} cy="35" rx="26" ry="31" fill="#fffdf8" stroke="#111" strokeWidth="5" />
        <ellipse cx={cx + 8} cy="40" rx="13" ry="17" fill="#111" />
        <circle cx={cx + 3} cy="33" r="4.5" fill="#fffdf8" />
      </g>
    ))}
  </svg>
);
