import type { TrophyKind } from "@/lib/book";

const METAL: Record<TrophyKind, { cup: string; rim: string; ribbon: string }> = {
  national: { cup: "#e2b657", rim: "#8a6a1f", ribbon: "#8f2d2d" },
  conference: { cup: "#d5dbe3", rim: "#6d7782", ribbon: "#1f4e79" },
  division: { cup: "#d9a15a", rim: "#7a5424", ribbon: "#3d6b4f" },
  bowl: { cup: "#f0d48a", rim: "#8a6a1f", ribbon: "#6a2c3e" },
  heisman: { cup: "#c9862a", rim: "#6b4514", ribbon: "#5c3b1e" },
  award: { cup: "#f4f7fb", rim: "#8b93a0", ribbon: "#1f6b45" },
};

export function TrophyArt({ kind, title }: { kind: TrophyKind; title: string }) {
  const metal = METAL[kind];
  return (
    <svg className="trophy-art" viewBox="0 0 120 140" role="img" aria-label={title}>
      <title>{title}</title>
      {kind === "heisman" ? <Heisman metal={metal} /> : kind === "bowl" ? <Bowl metal={metal} /> : <Cup metal={metal} />}
    </svg>
  );
}

function Cup({ metal }: { metal: { cup: string; rim: string; ribbon: string } }) {
  return (
    <>
      <path d="M38 18h44v18c0 16-8 28-22 32-14-4-22-16-22-32V18z" fill={metal.cup} stroke={metal.rim} strokeWidth="2" />
      <path d="M38 24h-12c0 14 6 22 14 24" fill="none" stroke={metal.rim} strokeWidth="3" />
      <path d="M82 24h12c0 14-6 22-14 24" fill="none" stroke={metal.rim} strokeWidth="3" />
      <rect x="54" y="66" width="12" height="28" fill={metal.rim} />
      <rect x="38" y="94" width="44" height="8" rx="2" fill={metal.rim} />
      <path d="M46 102h28l6 16H40l6-16z" fill={metal.ribbon} />
      <circle cx="60" cy="36" r="7" fill={metal.rim} />
    </>
  );
}

function Bowl({ metal }: { metal: { cup: string; rim: string; ribbon: string } }) {
  return (
    <>
      <ellipse cx="60" cy="58" rx="34" ry="16" fill={metal.cup} stroke={metal.rim} strokeWidth="2" />
      <path d="M26 58c0 18 14 32 34 32s34-14 34-32" fill={metal.cup} stroke={metal.rim} strokeWidth="2" />
      <rect x="52" y="90" width="16" height="16" fill={metal.rim} />
      <path d="M40 106h40l6 14H34l6-14z" fill={metal.ribbon} />
    </>
  );
}

function Heisman({ metal }: { metal: { cup: string; rim: string; ribbon: string } }) {
  return (
    <>
      <circle cx="60" cy="28" r="10" fill={metal.cup} stroke={metal.rim} strokeWidth="2" />
      <path d="M48 40h24l6 28H42l6-28z" fill={metal.cup} stroke={metal.rim} strokeWidth="2" />
      <path d="M72 46h22l-4 8H70" fill={metal.cup} stroke={metal.rim} strokeWidth="2" />
      <rect x="46" y="96" width="28" height="8" fill={metal.rim} />
      <path d="M40 104h40l6 16H34l6-16z" fill={metal.ribbon} />
    </>
  );
}
