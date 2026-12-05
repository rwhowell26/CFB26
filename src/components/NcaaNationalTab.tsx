"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { NcaaSchoolPicker, type NcaaPickerTarget } from "@/components/NcaaSchoolPicker";
import { TeamLogo } from "@/components/TeamLogo";
import {
  NCAA_CURRENT_DECADE_ID,
  NCAA_DECADES,
  NCAA_SEASONS,
  currentAcademicYear,
  formatUpcomingDate,
  formatYearLabel,
  isFutureAcademicYear,
  isTitleOverridden,
  latestChampions,
  schoolCountWithTitles,
  schoolTitleCount,
  sportsBySeason,
  sportsForDecade,
  titleCell,
  titleLeaders,
  totalTitles,
  type NcaaDecade,
  type NcaaSeason,
  type NcaaSport,
  type NcaaTitleCell,
  type NcaaTitleLeader,
  type NcaaTitleOverrides,
} from "@/lib/ncaa-championships";
import { useNcaaNational } from "@/lib/ncaa-national-storage";
import { schoolById, schoolByName, type NcaaSchool } from "@/lib/ncaa-schools";
import { teamFillColors } from "@/lib/team-colors";

function LatestCell({
  cell,
  onSelect,
}: {
  cell: NcaaTitleCell;
  onSelect: (school: NcaaSchool) => void;
}) {
  if (cell.kind === "upcoming") {
    return <span className="ncaa-latest-soon">{formatUpcomingDate(cell.date)}</span>;
  }
  if (cell.kind !== "champions") return null;
  return (
    <>
      {cell.names.map((name, index) => {
        const school = cell.schools[index] ?? null;
        const fill = teamFillColors(school?.color, school?.alternateColor, school?.id);
        return (
          <button
            key={`${name}-${index}`}
            type="button"
            className="ncaa-latest-chip"
            style={{ backgroundColor: fill.backgroundColor, color: fill.color }}
            onClick={() => school && onSelect(school)}
          >
            {school ? <TeamLogo team={school} onFill={fill.backgroundColor} /> : null}
            {school?.shortName ?? name}
          </button>
        );
      })}
    </>
  );
}

function ChampTile({
  school,
  name,
  compact,
  dimmed,
  onClick,
}: {
  school: NcaaSchool | null;
  name: string;
  compact?: boolean;
  dimmed?: boolean;
  onClick: () => void;
}) {
  const fill = teamFillColors(school?.color, school?.alternateColor, school?.id);
  return (
    <button
      type="button"
      className={`ncaa-tile${compact ? " is-compact" : ""}${dimmed ? " is-dim" : ""}`}
      style={{ backgroundColor: fill.backgroundColor, color: fill.color }}
      onClick={onClick}
      aria-label={school ? `Change champion, currently ${school.name}` : `Change champion, currently ${name}`}
    >
      {school ? (
        <TeamLogo
          team={school}
          className={compact ? "" : "ncaa-tile-logo"}
          onFill={fill.backgroundColor}
          fallback={school.abbreviation}
        />
      ) : null}
      <span className="ncaa-tile-name">{school?.shortName ?? name}</span>
    </button>
  );
}

function TitleCellView({
  cell,
  year,
  sport,
  focusedId,
  overridden,
  onEdit,
}: {
  cell: NcaaTitleCell;
  year: string;
  sport: NcaaSport;
  focusedId: string | null;
  overridden: boolean;
  onEdit: (sport: NcaaSport, year: string) => void;
}) {
  const current = year === currentAcademicYear();
  const open = () => onEdit(sport, year);
  const slotClass = `ncaa-cell${current ? " is-current" : ""}${overridden ? " is-overridden" : ""}`;

  if (cell.kind === "upcoming") {
    return (
      <button
        type="button"
        className={`${slotClass} is-upcoming is-slot`}
        onClick={open}
        aria-label={`Add ${sport.label} champion for ${formatYearLabel(year)}. Final ${formatUpcomingDate(cell.date)}`}
      >
        <span className="ncaa-upcoming-date">{formatUpcomingDate(cell.date)}</span>
        <span className="ncaa-upcoming-label">Add</span>
      </button>
    );
  }
  if (cell.kind === "empty") {
    const future = isFutureAcademicYear(year);
    return (
      <button
        type="button"
        className={`${slotClass} is-empty is-slot${future ? " is-future" : ""}`}
        onClick={open}
        aria-label={`Add ${sport.label} champion for ${formatYearLabel(year)}`}
      >
        {future || current ? "TBD" : "Add"}
      </button>
    );
  }

  const split = cell.names.length > 1;
  return (
    <div className={`${slotClass} is-filled${split ? " is-split" : ""}`}>
      {cell.names.map((name, index) => {
        const school = cell.schools[index] ?? null;
        return (
          <ChampTile
            key={`${name}-${index}`}
            school={school}
            name={name}
            compact={split}
            dimmed={Boolean(focusedId && school && school.id !== focusedId)}
            onClick={open}
          />
        );
      })}
    </div>
  );
}

function DecadeGrid({
  decade,
  season,
  focusedId,
  overrides,
  onEdit,
}: {
  decade: NcaaDecade;
  season: NcaaSeason | "all";
  focusedId: string | null;
  overrides: NcaaTitleOverrides;
  onEdit: (sport: NcaaSport, year: string) => void;
}) {
  const sports = sportsForDecade(decade, season, overrides);
  const groups = sportsBySeason(sports);
  const columns = `var(--ncaa-sport-col, 9.6rem) repeat(${decade.years.length}, var(--ncaa-year-col, 6.2rem))`;

  if (sports.length === 0) {
    return <p className="ncaa-empty">No titles in this decade for that filter.</p>;
  }

  return (
    <div className="ncaa-grid-scroll">
      <div className="ncaa-grid" style={{ gridTemplateColumns: columns }}>
        <div className="ncaa-grid-corner">Sport</div>
        {decade.years.map((year) => (
          <div
            key={year}
            className={`ncaa-year-head${year === currentAcademicYear() ? " is-current" : ""}`}
          >
            {formatYearLabel(year)}
          </div>
        ))}
        {groups.map((group) => (
          <div key={group.season} className="ncaa-season-block">
            <div className="ncaa-season-label" style={{ gridColumn: "1 / -1" }}>
              <span>
                {group.season === "fall" ? "Fall" : group.season === "winter" ? "Winter" : "Spring"}
              </span>
            </div>
            {group.sports.map((sport) => (
              <SportRow
                key={sport.id}
                sport={sport}
                decade={decade}
                focusedId={focusedId}
                overrides={overrides}
                onEdit={onEdit}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function SportRow({
  sport,
  decade,
  focusedId,
  overrides,
  onEdit,
}: {
  sport: NcaaSport;
  decade: NcaaDecade;
  focusedId: string | null;
  overrides: NcaaTitleOverrides;
  onEdit: (sport: NcaaSport, year: string) => void;
}) {
  return (
    <>
      <div className="ncaa-sport-label">
        <span>{sport.label}</span>
      </div>
      {decade.years.map((year) => (
        <TitleCellView
          key={`${sport.id}-${year}`}
          cell={titleCell(sport.id, year, overrides)}
          year={year}
          sport={sport}
          focusedId={focusedId}
          overridden={isTitleOverridden(overrides, sport.id, year)}
          onEdit={onEdit}
        />
      ))}
    </>
  );
}

function LeaderRows({
  rows,
  focusedId,
  ranked,
  onSelect,
}: {
  rows: NcaaTitleLeader[];
  focusedId: string | null;
  ranked?: boolean;
  onSelect: (school: NcaaSchool) => void;
}) {
  return (
    <ol className="ncaa-leader-list">
      {rows.map((row) => (
        <li key={row.school.id}>
          <button
            type="button"
            className={focusedId === row.school.id ? "is-active" : ""}
            onClick={() => onSelect(row.school)}
          >
            {ranked ? <span className="ncaa-leader-rank">{row.rank}</span> : null}
            <TeamLogo team={row.school} />
            <span>{row.school.shortName}</span>
            <strong>{row.titles}</strong>
          </button>
        </li>
      ))}
    </ol>
  );
}

function AllTimePanel({
  rows,
  focusedId,
  query,
  onQuery,
  onSelect,
  compact,
}: {
  rows: NcaaTitleLeader[];
  focusedId: string | null;
  query: string;
  onQuery: (value: string) => void;
  onSelect: (school: NcaaSchool) => void;
  compact?: boolean;
}) {
  const needle = query.trim().toLowerCase();
  const filtered = needle
    ? rows.filter(
        (row) =>
          row.school.name.toLowerCase().includes(needle) ||
          row.school.shortName.toLowerCase().includes(needle) ||
          row.school.abbreviation.toLowerCase().includes(needle),
      )
    : rows;
  return (
    <>
      <input
        type="search"
        className="ncaa-alltime-search"
        placeholder="Search the full list"
        value={query}
        onChange={(event) => onQuery(event.target.value)}
        aria-label="Search all-time champions"
      />
      <p className="ncaa-alltime-meta">
        {needle
          ? `${filtered.length} of ${rows.length} schools`
          : `${rows.length} schools`}
      </p>
      <div className={compact ? "ncaa-alltime-scroll" : "ncaa-alltime-full"}>
        {filtered.length ? (
          <LeaderRows rows={filtered} focusedId={focusedId} ranked onSelect={onSelect} />
        ) : (
          <p className="ncaa-empty">No schools match that search.</p>
        )}
      </div>
    </>
  );
}

export function NcaaNationalTab() {
  const { overrides, setChampion, restoreChampion } = useNcaaNational();
  const [decadeId, setDecadeId] = useState(NCAA_CURRENT_DECADE_ID);
  const [season, setSeason] = useState<NcaaSeason | "all">("all");
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [picker, setPicker] = useState<NcaaPickerTarget | null>(null);
  const [allTimeOpen, setAllTimeOpen] = useState(false);
  const [allTimeQuery, setAllTimeQuery] = useState("");
  const jumpTarget = useRef<string | null>(null);
  const decade = NCAA_DECADES.find((item) => item.id === decadeId) ?? NCAA_DECADES[0];
  const allTime = useMemo(() => titleLeaders(null, null, overrides), [overrides]);
  const decadeLeaders = useMemo(() => titleLeaders(decade, 8, overrides), [decade, overrides]);
  const latest = useMemo(() => latestChampions(new Date(), overrides), [overrides]);
  const focusedSchool = schoolById(focusedId);
  const focusedCount = focusedId ? schoolTitleCount(focusedId, overrides) : 0;
  const crowns = totalTitles(overrides);
  const schoolCount = schoolCountWithTitles(overrides);

  useEffect(() => {
    if (!allTimeOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setAllTimeOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [allTimeOpen]);

  useEffect(() => {
    const onScroll = () => {
      if (jumpTarget.current) {
        setDecadeId(jumpTarget.current);
        return;
      }
      const last = NCAA_DECADES.at(-1)?.id;
      if (
        last &&
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 32
      ) {
        setDecadeId(last);
        return;
      }
      const marker = 180;
      let current = NCAA_DECADES[0]?.id ?? NCAA_CURRENT_DECADE_ID;
      for (const item of NCAA_DECADES) {
        const node = document.getElementById(`ncaa-decade-${item.id}`);
        if (!node) continue;
        if (node.getBoundingClientRect().top <= marker) current = item.id;
      }
      setDecadeId(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const selectSchool = (school: NcaaSchool) => {
    setFocusedId((current) => (current === school.id ? null : school.id));
  };

  const openEditor = (sport: NcaaSport, year: string) => {
    const cell = titleCell(sport.id, year, overrides);
    setPicker({
      sport,
      year,
      currentNames: cell.kind === "champions" ? cell.names : [],
    });
  };

  const jumpToDecade = (id: string) => {
    jumpTarget.current = id;
    setDecadeId(id);
    document.getElementById(`ncaa-decade-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    const row = document.querySelector<HTMLElement>(".ncaa-decades");
    const chip = document.querySelector<HTMLElement>(`[data-decade="${id}"]`);
    if (row && chip) {
      row.scrollTo({
        left: chip.offsetLeft - row.clientWidth / 2 + chip.clientWidth / 2,
        behavior: "smooth",
      });
    }
    window.setTimeout(() => {
      if (jumpTarget.current === id) jumpTarget.current = null;
    }, 1600);
  };

  return (
    <div className="ncaa-national">
      {latest.length > 0 ? (
        <section className="ncaa-latest" aria-label="This academic year">
          <div className="ncaa-latest-copy">
            <p className="ncaa-latest-kicker">{currentAcademicYear()}</p>
            <h2>This year so far</h2>
          </div>
          <ul className="ncaa-latest-list">
            {latest.map((item) => (
              <li key={item.sport.id}>
                <span className="ncaa-latest-sport">{item.sport.shortLabel}</span>
                <LatestCell cell={item.cell} onSelect={selectSchool} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="ncaa-toolbar">
        <div className="ncaa-decades" role="navigation" aria-label="Jump to decade">
          {NCAA_DECADES.map((item) => (
            <button
              key={item.id}
              type="button"
              data-decade={item.id}
              aria-current={item.id === decadeId ? "true" : undefined}
              className={item.id === decadeId ? "active" : ""}
              onClick={() => jumpToDecade(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="ncaa-seasons" role="group" aria-label="Season">
          <button
            type="button"
            className={season === "all" ? "active" : ""}
            onClick={() => setSeason("all")}
          >
            All
          </button>
          {NCAA_SEASONS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={season === item.id ? "active" : ""}
              onClick={() => setSeason(item.id)}
            >
              {item.label}
            </button>
          ))}
          <button type="button" className="ncaa-alltime-btn" onClick={() => setAllTimeOpen(true)}>
            All-time list
          </button>
        </div>
      </div>

      <p className={`ncaa-focus${focusedSchool ? "" : " is-empty"}`}>
        {focusedSchool ? (
          <>
            Highlighting {focusedSchool.name}
            {focusedCount ? ` · ${focusedCount} National titles` : ""}
          </>
        ) : (
          <span>Click a year to add or change a champion. Click a school in the list to highlight it.</span>
        )}
        <button
          type="button"
          className="ghost-btn"
          onClick={() => setFocusedId(null)}
          disabled={!focusedSchool}
        >
          Clear
        </button>
      </p>

      <div className="ncaa-layout">
        <div className="ncaa-decades-stack">
          {NCAA_DECADES.map((item) => (
            <section
              key={item.id}
              id={`ncaa-decade-${item.id}`}
              className="ncaa-decade-block"
              aria-labelledby={`ncaa-decade-label-${item.id}`}
            >
              <header className="ncaa-decade-head">
                <h2 id={`ncaa-decade-label-${item.id}`}>{item.label}</h2>
                <p>
                  {formatYearLabel(item.years[0] ?? "")} – {formatYearLabel(item.years.at(-1) ?? "")}
                </p>
              </header>
              <DecadeGrid
                decade={item}
                season={season}
                focusedId={focusedId}
                overrides={overrides}
                onEdit={openEditor}
              />
            </section>
          ))}
        </div>
        <aside className="ncaa-leaders" aria-label="Title leaders">
          <section>
            <h2>{decade.label} leaders</h2>
            <LeaderRows rows={decadeLeaders} focusedId={focusedId} onSelect={selectSchool} />
          </section>
          <section id="ncaa-all-time">
            <div className="ncaa-alltime-head">
              <h2>All-time</h2>
              <button type="button" className="ghost-btn" onClick={() => setAllTimeOpen(true)}>
                Full list
              </button>
            </div>
            <p className="ncaa-alltime-meta">
              {schoolCount} schools · {crowns.toLocaleString()} titles
            </p>
            <AllTimePanel
              rows={allTime}
              focusedId={focusedId}
              query={allTimeQuery}
              onQuery={setAllTimeQuery}
              onSelect={selectSchool}
              compact
            />
          </section>
        </aside>
      </div>

      {allTimeOpen ? (
        <div className="modal-backdrop" onClick={() => setAllTimeOpen(false)} role="presentation">
          <div
            className="modal-card ncaa-alltime-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ncaa-alltime-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="modal-header">
              <div>
                <p className="eyebrow">National titles</p>
                <h2 id="ncaa-alltime-title">All-time list</h2>
                <p>
                  {schoolCount} schools · {crowns.toLocaleString()} crowns from the year-by-year board
                </p>
              </div>
              <button type="button" className="ghost-btn" onClick={() => setAllTimeOpen(false)}>
                Close
              </button>
            </header>
            <AllTimePanel
              rows={allTime}
              focusedId={focusedId}
              query={allTimeQuery}
              onQuery={setAllTimeQuery}
              onSelect={(school) => {
                selectSchool(school);
                setAllTimeOpen(false);
              }}
            />
          </div>
        </div>
      ) : null}

      {picker ? (
        <NcaaSchoolPicker
          target={picker}
          onPick={(name) => {
            setChampion(picker.sport.id, picker.year, name);
            const school = schoolByName(name);
            if (school) setFocusedId(school.id);
            setPicker(null);
          }}
          onClear={() => {
            setChampion(picker.sport.id, picker.year, "");
            setPicker(null);
          }}
          onRestore={() => {
            restoreChampion(picker.sport.id, picker.year);
            setPicker(null);
          }}
          onClose={() => setPicker(null)}
        />
      ) : null}
    </div>
  );
}
