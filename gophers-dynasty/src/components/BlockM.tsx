export function BlockM({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 80 80" aria-hidden>
      <rect width="80" height="80" rx="10" fill="#7A0019" />
      <rect x="4" y="4" width="72" height="72" rx="7" fill="none" stroke="#FFCC33" strokeWidth="3" />
      <path
        d="M16 58 V22 h10 l14 24 14-24 h10 v36 h-9 V34 L41 54 h-2 L25 34 v24z"
        fill="#FFCC33"
      />
    </svg>
  );
}
