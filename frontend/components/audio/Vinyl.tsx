/** Black vinyl record with grooves and a white label carrying an asterisk. */
export function Vinyl({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden>
      <circle cx="100" cy="100" r="99" fill="#000" />
      {[90, 82, 74, 66, 58, 50].map((r) => (
        <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="#fff" strokeOpacity={r % 16 === 2 ? 0.28 : 0.14} strokeWidth="1" />
      ))}
      {/* light catch, so the spin is visible */}
      <path d="M100 12 A88 88 0 0 1 176 56" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" />
      <circle cx="100" cy="100" r="34" fill="#fff" />
      <circle cx="100" cy="100" r="34" fill="none" stroke="#000" strokeWidth="2" />
      <g transform="translate(78 78) scale(0.44)">
        {[0, 45, 90, 135].map((a) => (
          <rect key={a} x="40" y="2" width="20" height="96" rx="10" fill="#000" transform={`rotate(${a} 50 50)`} />
        ))}
      </g>
      <circle cx="100" cy="100" r="4" fill="#fff" stroke="#000" strokeWidth="2" />
    </svg>
  );
}
