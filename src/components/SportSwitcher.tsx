"use client";

import type { SportId } from "@/lib/cbb-season";

type Props = {
  sport: SportId;
  onChange: (sport: SportId) => void;
};

export function SportSwitcher({ sport, onChange }: Props) {
  return (
    <div className="sport-bar">
      <div className={`sport-slider sport-${sport}`} role="tablist" aria-label="Sport">
        <span className="sport-slider-pill" aria-hidden />
        <button
          type="button"
          role="tab"
          aria-selected={sport === "cfb"}
          className={sport === "cfb" ? "active" : ""}
          onClick={() => onChange("cfb")}
        >
          CFB
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={sport === "cbb"}
          className={sport === "cbb" ? "active" : ""}
          onClick={() => onChange("cbb")}
        >
          CBB
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={sport === "wc"}
          className={sport === "wc" ? "active" : ""}
          onClick={() => onChange("wc")}
        >
          <span className="sport-label-full">World Cup 2030</span>
          <span className="sport-label-short">WC 2030</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={sport === "ncaa"}
          className={sport === "ncaa" ? "active" : ""}
          onClick={() => onChange("ncaa")}
        >
          NCAA
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={sport === "dynasty"}
          className={sport === "dynasty" ? "active" : ""}
          onClick={() => onChange("dynasty")}
        >
          Dynasty
        </button>
      </div>
    </div>
  );
}
