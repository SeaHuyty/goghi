// Audio icons, drawn like components/ui/Icons (24px grid, 2.2 stroke).
type P = { className?: string };
const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

const Speaker = () => <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />;

export const SoundOnIcon = ({ className = "size-5" }: P) => (
  <svg {...base} className={className}>
    <Speaker />
    <path d="M15.5 9a4.5 4.5 0 0 1 0 6" />
    <path d="M18.5 6.5a8 8 0 0 1 0 11" />
  </svg>
);

export const SoundOffIcon = ({ className = "size-5" }: P) => (
  <svg {...base} className={className}>
    <Speaker />
    <path d="m16 9.5 5 5M21 9.5l-5 5" />
  </svg>
);

export const PlayIcon = ({ className = "size-5" }: P) => (
  <svg {...base} className={className}>
    <path d="M7 4.5v15l12-7.5z" fill="currentColor" />
  </svg>
);

export const PauseIcon = ({ className = "size-5" }: P) => (
  <svg {...base} className={className}>
    <path d="M7 5v14M17 5v14" strokeWidth={3.4} strokeLinecap="square" />
  </svg>
);

export const ExternalIcon = ({ className = "size-3" }: P) => (
  <svg {...base} className={className}>
    <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
  </svg>
);
