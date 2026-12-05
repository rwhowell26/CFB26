"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { WorldCupFlag } from "@/components/WorldCupFlag";
import { nationsFor, type Nation } from "@/lib/world-cup-nations";
import { WORLD_CUP_HOSTS, type FederationId } from "@/lib/world-cup";

const HOST_IDS = new Set(WORLD_CUP_HOSTS.map((host) => host.nationId));

export type TeamPickerTarget = {
  federation: FederationId;
  title: string;
  currentId: string | null;
  usedIds: Set<string>;
  onPick: (nationId: string | null) => void;
};

type Props = {
  target: TeamPickerTarget;
  onClose: () => void;
};

export function WorldCupTeamPicker({ target, onClose }: Props) {
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const teams = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return nationsFor(target.federation).filter((nation) => {
      if (HOST_IDS.has(nation.id) && nation.id !== target.currentId) return false;
      if (needle && !nation.name.toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [target.federation, target.currentId, query]);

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
        className="modal-card wc-picker"
        role="dialog"
        aria-modal="true"
        aria-labelledby="wc-picker-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="modal-header">
          <div>
            <p className="eyebrow">Add team</p>
            <h2 id="wc-picker-title">{target.title}</h2>
            <p>{target.federation.toUpperCase()} sides · click a team to place them</p>
          </div>
          <button type="button" className="ghost-btn" onClick={onClose}>
            Close
          </button>
        </header>
        <div className="bowl-picker-tools">
          <input
            ref={searchRef}
            type="search"
            placeholder="Search teams"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {target.currentId ? (
            <button type="button" className="ghost-btn" onClick={() => target.onPick(null)}>
              Clear slot
            </button>
          ) : null}
        </div>
        {teams.length ? (
          <ul className="bowl-picker-list">
            {teams.map((nation) => (
              <PickerRow
                key={nation.id}
                nation={nation}
                selected={nation.id === target.currentId}
                used={target.usedIds.has(nation.id) && nation.id !== target.currentId}
                onPick={target.onPick}
              />
            ))}
          </ul>
        ) : (
          <p className="bowl-picker-empty">No matching teams.</p>
        )}
      </div>
    </div>
  );
}

function PickerRow({
  nation,
  selected,
  used,
  onPick,
}: {
  nation: Nation;
  selected: boolean;
  used: boolean;
  onPick: (nationId: string | null) => void;
}) {
  return (
    <li>
      <button
        type="button"
        className={`bowl-picker-row${selected ? " is-selected" : ""}${used ? " is-locked" : ""}`}
        disabled={used}
        onClick={() => onPick(nation.id)}
      >
        <WorldCupFlag nation={nation} className="wc-flag-sm" />
        <span className="bowl-slot-copy">
          <strong>{nation.name}</strong>
          <span>{selected ? "This slot" : used ? "Already placed" : "Available"}</span>
        </span>
      </button>
    </li>
  );
}
