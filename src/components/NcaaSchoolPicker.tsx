"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { TeamLogo } from "@/components/TeamLogo";
import {
  baseChampionRaw,
  formatUpcomingDate,
  formatYearLabel,
  nextPostseasonDate,
  splitChampionNames,
  type NcaaSport,
} from "@/lib/ncaa-championships";
import { emptyFieldSlot, type NcaaFieldSlot } from "@/lib/ncaa-fields";
import { searchSchools, schoolByName, type NcaaSchool } from "@/lib/ncaa-schools";
import { teamFillColors } from "@/lib/team-colors";

export type NcaaPickerTarget = {
  sport: NcaaSport;
  year: string;
  currentNames: string[];
};

type Props = {
  target: NcaaPickerTarget;
  field?: NcaaFieldSlot;
  originalRaw?: string;
  seededDate?: string;
  /** Conference boards pick champion(s) only; National keeps the contention field. */
  mode?: "field" | "champion";
  /** Limit search to these schools. National / Rivalries omit this. */
  pool?: readonly NcaaSchool[];
  onPick: (name: string) => void;
  onClear: () => void;
  onRestore: () => void;
  onAddTeam: (name: string) => void;
  onEliminate: (name: string) => void;
  onRestoreTeam: (name: string) => void;
  onSetDate: (nextDate: string) => void;
  onClearField: () => void;
  onClose: () => void;
};

export function NcaaSchoolPicker({
  target,
  field = emptyFieldSlot(),
  originalRaw,
  seededDate,
  mode = "field",
  pool,
  onPick,
  onClear,
  onRestore,
  onAddTeam,
  onEliminate,
  onRestoreTeam,
  onSetDate,
  onClearField,
  onClose,
}: Props) {
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const sheetRaw = originalRaw ?? baseChampionRaw(target.sport.id, target.year) ?? "";
  const currentIds = new Set(
    target.currentNames.map((name) => schoolByName(name)?.id).filter((id): id is string => Boolean(id)),
  );
  const remainingIds = new Set(
    field.remaining.map((name) => schoolByName(name)?.id).filter((id): id is string => Boolean(id)),
  );
  const original = sheetRaw ? splitChampionNames(sheetRaw).join(" / ") : "";
  const current = target.currentNames.join(" / ");
  const overridden = current !== original;
  const fallbackDate = seededDate ?? nextPostseasonDate(target.sport.id, target.year) ?? "";
  const dateValue = field.nextDate || fallbackDate;
  const championOnly = mode === "champion";
  const schools = useMemo(() => searchSchools(query, pool), [query, pool]);
  const remainingSchools = useMemo(
    () => field.remaining.map((name) => schoolByName(name)).filter((school): school is NcaaSchool => Boolean(school)),
    [field.remaining],
  );
  const eliminatedSchools = useMemo(
    () => field.eliminated.map((name) => schoolByName(name)).filter((school): school is NcaaSchool => Boolean(school)),
    [field.eliminated],
  );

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
              {championOnly
                ? current
                  ? `Now ${current}. Click another school to add a co-champion, or click a selected school to remove it.`
                  : "Search and select the champion. Click more than one school for co-champions."
                : current
                  ? `Now ${current}. Add the field, then eliminate teams as they go.`
                  : "Add teams still in contention, then eliminate them as the field shrinks."}
            </p>
          </div>
          <button type="button" className="ghost-btn" onClick={onClose}>
            Close
          </button>
        </header>

        {championOnly ? null : (
        <label className="ncaa-next-date">
          <span>Next postseason game</span>
          <input
            type="date"
            value={dateValue}
            onChange={(event) => onSetDate(event.target.value)}
          />
          {dateValue ? <em>{formatUpcomingDate(dateValue)}</em> : null}
        </label>
        )}

        {championOnly ? (
        <section className="ncaa-field-editor" aria-label="Selected champions">
          <div className="ncaa-field-editor-head">
            <h3>Champion{target.currentNames.length > 1 ? "s" : ""}</h3>
            <p>
              {target.currentNames.length
                ? `${target.currentNames.length} selected · click a logo to remove`
                : "Search below to pick the champion."}
            </p>
          </div>
          {target.currentNames.length ? (
            <ul className="ncaa-field-picker-logos" style={{ "--ncaa-field-count": target.currentNames.length } as CSSProperties}>
              {target.currentNames.map((name) => {
                const school = schoolByName(name);
                if (!school) {
                  return (
                    <li key={name}>
                      <button type="button" className="ncaa-field-elim" onClick={() => onPick(name)}>
                        <span>{name}</span>
                      </button>
                    </li>
                  );
                }
                return (
                  <li key={school.id}>
                    <button
                      type="button"
                      className="ncaa-field-elim"
                      onClick={() => onPick(school.name)}
                      aria-label={`Remove ${school.name}`}
                      title={`Remove ${school.name}`}
                    >
                      <TeamLogo team={school} fallback={school.abbreviation} />
                      <span>{school.shortName}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="ncaa-field-empty">No champion selected yet.</p>
          )}
        </section>
        ) : (
        <section className="ncaa-field-editor" aria-label="Teams in contention">
          <div className="ncaa-field-editor-head">
            <h3>In contention</h3>
            <p>
              {remainingSchools.length
                ? `${remainingSchools.length} remaining · click a logo to eliminate`
                : "Search below to add the field. Logos shrink to fit."}
            </p>
            {field.remaining.length || field.eliminated.length ? (
              <button type="button" className="ghost-btn" onClick={onClearField}>
                Clear field
              </button>
            ) : null}
          </div>
          {remainingSchools.length ? (
            <ul className="ncaa-field-picker-logos" style={{ "--ncaa-field-count": remainingSchools.length } as CSSProperties}>
              {remainingSchools.map((school) => (
                <li key={school.id}>
                  <button
                    type="button"
                    className="ncaa-field-elim"
                    onClick={() => onEliminate(school.name)}
                    aria-label={`Eliminate ${school.name}`}
                    title={`Eliminate ${school.name}`}
                  >
                    <TeamLogo team={school} fallback={school.abbreviation} />
                    <span>{school.shortName}</span>
                  </button>
                  <button
                    type="button"
                    className="ncaa-field-crown"
                    onClick={() => onPick(school.name)}
                  >
                    Crown
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="ncaa-field-empty">No teams in the field yet.</p>
          )}
          {eliminatedSchools.length ? (
            <div className="ncaa-field-out">
              <p>Eliminated</p>
              <ul>
                {eliminatedSchools.map((school) => (
                  <li key={school.id}>
                    <button type="button" onClick={() => onRestoreTeam(school.name)} title={`Restore ${school.name}`}>
                      <TeamLogo team={school} fallback={school.abbreviation} />
                      <span>{school.shortName}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
        )}

        <div className="bowl-picker-tools">
          <input
            ref={searchRef}
            type="search"
            placeholder={
              championOnly
                ? pool
                  ? "Search conference members"
                  : "Search for a champion"
                : "Add a school to the field"
            }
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
                inField={remainingIds.has(school.id)}
                championOnly={championOnly}
                onAdd={championOnly ? onPick : onAddTeam}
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
  inField,
  championOnly,
  onAdd,
  onPick,
}: {
  school: NcaaSchool;
  selected: boolean;
  inField: boolean;
  championOnly: boolean;
  onAdd: (name: string) => void;
  onPick: (name: string) => void;
}) {
  const fill = teamFillColors(school.color, school.alternateColor, school.id);
  return (
    <li>
      <div className={`bowl-picker-row ncaa-picker-add${selected ? " is-selected" : ""}${inField ? " is-in-field" : ""}`}>
        <button type="button" className="ncaa-picker-add-main" onClick={() => onAdd(school.name)}>
          <TeamLogo team={school} onFill={fill.backgroundColor} />
          <span className="bowl-slot-copy">
            <strong>{school.name}</strong>
            <span>
              {championOnly
                ? selected
                  ? "Selected champion · click to remove"
                  : "Set as champion"
                : selected
                  ? "This champion"
                  : inField
                    ? "In the field"
                    : "Add to field"}
            </span>
          </span>
        </button>
        {championOnly ? null : (
          <button type="button" className="ncaa-field-crown" onClick={() => onPick(school.name)}>
            Crown
          </button>
        )}
      </div>
    </li>
  );
}
