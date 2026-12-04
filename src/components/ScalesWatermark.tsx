export function ScalesWatermark() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.06] select-none"
    >
      <svg
        viewBox="0 0 240 220"
        className="w-[92mm] h-[84mm] text-slate-800"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <line x1="120" y1="22" x2="120" y2="195" />
        <path d="M78 198h84" strokeWidth="5" />
        <path d="M92 188h56" strokeWidth="4" />
        <path d="M40 56h160" strokeWidth="4.5" />
        <circle cx="120" cy="22" r="7" fill="currentColor" />
        {/* Left scale */}
        <path d="M46 56L24 118M46 56l22 62" strokeWidth="2.5" />
        <path d="M16 118c0 16 13.5 26 30 26s30-10 30-26H16z" fill="currentColor" fillOpacity="0.25" />
        {/* Right scale */}
        <path d="M194 56l-22 62M194 56l22 62" strokeWidth="2.5" />
        <path d="M164 118c0 16 13.5 26 30 26s30-10 30-26h-60z" fill="currentColor" fillOpacity="0.25" />
      </svg>
    </div>
  );
}
