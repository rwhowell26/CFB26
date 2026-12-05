"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { TeamLogo } from "@/components/TeamLogo";
import {
  baseChampionRaw,
  formatYearLabel,
  splitChampionNames,
  type NcaaSport,
} from "@/lib/ncaa-championships";
import { searchSchools, schoolByName, type NcaaSchool } from "@/lib/ncaa-schools";
import { teamFillColors } from "@/lib/team-colors";

export type NcaaPickerTarget = {
  sport: NcaaSport;
  year: string;
  currentNames: string[];
};

type Props = {
  target: NcaaPickerTarget;
  onPick: (name: string) => void;
  onClear: () => void;
  onRestore: () => void;
  onClose: () => void;
};

export function NcaaSchoolPicker({ target, onPick, onClear, onRestore, onClose }: Props) {
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const originalRaw = baseChampionRaw(target.sport.id, target.year) ?? "";
  const currentIds = new Set(
    target.currentNames.map((name) => schoolByName(name)?.id).filter((id): id is string => Boolean(id)),
  );
  const original = originalRaw ? splitChampionNames(originalRaw).join(" / ") : "";
  const current = target.currentNames.join(" / ");
  const overridden = current !== original;
  const schools = useMemo(() => searchSchools(query), [query]);

  useEffect(() => {
    searchRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="modal-card bowl-picker ncaa-picker"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ncaa-picker-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="modal-header">
          <div>
            <p className="eyebrow">Champion</p>
            <h2 id="ncaa-picker-title">
              {target.sport.label} · {formatYearLabel(target.year)}
            </h2>
            <p>
              {current
                ? `Now ${current}. Click a school to change it.`
                : "Click a school to add this champion."}
            </p>
          </div>
          <button type="button" className="ghost-btn" onClick={onClose}>
            Close
          </button>
        </header>
        <div className="bowl-picker-tools">
          <input
            ref={searchRef}
            type="search"
            placeholder="Search schools"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {current ? (
            <button type="button" className="ghost-btn" onClick={onClear}>
              Clear slot
            </button>
          ) : null}
          {overridden ? (
            <button type="button" className="ghost-btn" onClick={onRestore}>
              Restore original
            </button>
          ) : null}
        </div>
        {schools.length ? (
          <ul className="bowl-picker-list">
            {schools.map((school) => (
              <PickerRow
                key={school.id}
                school={school}
                selected={currentIds.has(school.id)}
                onPick={onPick}
              />
            ))}
          </ul>
        ) : (
          <p className="bowl-picker-empty">No matching schools.</p>
        )}
      </div>
    </div>
  );
}

function PickerRow({
  school,
  selected,
  onPick,
}: {
  school: NcaaSchool;
  selected: boolean;
  onPick: (name: string) => void;
}) {
  const fill = teamFillColors(school.color, school.alternateColor, school.id);
  return (
    <li>
      <button
        type="button"
        className={`bowl-picker-row${selected ? " is-selected" : ""}`}
        onClick={() => onPick(school.name)}
      >
        <TeamLogo team={school} onFill={fill.backgroundColor} />
        <span className="bowl-slot-copy">
          <strong>{school.name}</strong>
          <span>{selected ? "This slot" : school.shortName}</span>
        </span>
      </button>
    </li>
  );
}
