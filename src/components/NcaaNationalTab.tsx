"use client";

import { useMemo, useState } from "react";
import { TeamLogo } from "@/components/TeamLogo";
import {
  NCAA_CURRENT_DECADE_ID,
  NCAA_DECADES,
  NCAA_SEASONS,
  currentAcademicYear,
  decadeById,
  formatUpcomingDate,
  formatYearLabel,
  isFutureAcademicYear,
  latestChampions,
  schoolTitleCount,
  sportsBySeason,
  sportsForDecade,
  titleCell,
  titleLeaders,
  type NcaaDecade,
  type NcaaSeason,
  type NcaaSport,
  type NcaaTitleCell,
} from "@/lib/ncaa-championships";
import { schoolById, type NcaaSchool } from "@/lib/ncaa-schools";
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
  onSelect,
}: {
  school: NcaaSchool | null;
  name: string;
  compact?: boolean;
  dimmed?: boolean;
  onSelect?: (school: NcaaSchool) => void;
}) {
  const fill = teamFillColors(school?.color, school?.alternateColor, school?.id);
  return (
    <button
      type="button"
      className={`ncaa-tile${compact ? " is-compact" : ""}${dimmed ? " is-dim" : ""}`}
      style={{ backgroundColor: fill.backgroundColor, color: fill.color }}
      onClick={() => school && onSelect?.(school)}
      aria-label={school ? `${school.name}. Show titles` : name}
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
  focusedId,
  onSelect,
}: {
  cell: NcaaTitleCell;
  year: string;
  focusedId: string | null;
  onSelect: (school: NcaaSchool) => void;
}) {
  const current = year === currentAcademicYear();
  if (cell.kind === "upcoming") {
    return (
      <div className={`ncaa-cell is-upcoming${current ? " is-current" : ""}`}>
        <span className="ncaa-upcoming-date">{formatUpcomingDate(cell.date)}</span>
        <span className="ncaa-upcoming-label">Final</span>
      </div>
    );
  }
  if (cell.kind === "empty") {
    const future = isFutureAcademicYear(year);
    return (
      <div
        className={`ncaa-cell is-empty${current ? " is-current" : ""}${future ? " is-future" : ""}`}
      >
        {future || current ? "TBD" : "—"}
      </div>
    );
  }

  const split = cell.names.length > 1;
  return (
    <div className={`ncaa-cell is-filled${current ? " is-current" : ""}${split ? " is-split" : ""}`}>
      {cell.names.map((name, index) => {
        const school = cell.schools[index] ?? null;
        return (
          <ChampTile
            key={`${name}-${index}`}
            school={school}
            name={name}
            compact={split}
            dimmed={Boolean(focusedId && school && school.id !== focusedId)}
            onSelect={onSelect}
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
  onSelect,
}: {
  decade: NcaaDecade;
  season: NcaaSeason | "all";
  focusedId: string | null;
  onSelect: (school: NcaaSchool) => void;
}) {
  const sports = sportsForDecade(decade, season);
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
                onSelect={onSelect}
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
  onSelect,
}: {
  sport: NcaaSport;
  decade: NcaaDecade;
  focusedId: string | null;
  onSelect: (school: NcaaSchool) => void;
}) {
  return (
    <>
      <div className="ncaa-sport-label">
        <span>{sport.label}</span>
      </div>
      {decade.years.map((year) => (
        <TitleCellView
          key={`${sport.id}-${year}`}
          cell={titleCell(sport.id, year)}
          year={year}
          focusedId={focusedId}
          onSelect={onSelect}
        />
      ))}
    </>
  );
}

export function NcaaNationalTab() {
  const [decadeId, setDecadeId] = useState(NCAA_CURRENT_DECADE_ID);
  const [season, setSeason] = useState<NcaaSeason | "all">("all");
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const decade = decadeById(decadeId);
  const allTime = useMemo(() => titleLeaders(null, 12), []);
  const decadeLeaders = useMemo(() => titleLeaders(decade, 8), [decade]);
  const latest = useMemo(() => latestChampions(), []);
  const focusedSchool = schoolById(focusedId);
  const focusedCount = focusedId ? schoolTitleCount(focusedId) : 0;

  const selectSchool = (school: NcaaSchool) => {
    setFocusedId((current) => (current === school.id ? null : school.id));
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
        <div className="ncaa-decades" role="tablist" aria-label="Decade">
          {NCAA_DECADES.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={item.id === decadeId}
              className={item.id === decadeId ? "active" : ""}
              onClick={() => setDecadeId(item.id)}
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
        </div>
      </div>

      <p className={`ncaa-focus${focusedSchool ? "" : " is-empty"}`}>
        {focusedSchool ? (
          <>
            Highlighting {focusedSchool.name}
            {focusedCount ? ` · ${focusedCount} National titles` : ""}
          </>
        ) : (
          <span>Click a champion to highlight that school</span>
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
        <DecadeGrid
          decade={decade}
          season={season}
          focusedId={focusedId}
          onSelect={selectSchool}
        />
        <aside className="ncaa-leaders" aria-label="Title leaders">
          <section>
            <h2>{decade.label} leaders</h2>
            <ol>
              {decadeLeaders.map((row) => (
                <li key={`decade-${row.school.id}`}>
                  <button
                    type="button"
                    className={focusedId === row.school.id ? "is-active" : ""}
                    onClick={() => selectSchool(row.school)}
                  >
                    <TeamLogo team={row.school} />
                    <span>{row.school.shortName}</span>
                    <strong>{row.titles}</strong>
                  </button>
                </li>
              ))}
            </ol>
          </section>
          <section>
            <h2>All-time</h2>
            <ol>
              {allTime.map((row, index) => (
                <li key={`all-${row.school.id}`}>
                  <button
                    type="button"
                    className={focusedId === row.school.id ? "is-active" : ""}
                    onClick={() => selectSchool(row.school)}
                  >
                    <span className="ncaa-leader-rank">{index + 1}</span>
                    <TeamLogo team={row.school} />
                    <span>{row.school.shortName}</span>
                    <strong>{row.titles}</strong>
                  </button>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </div>
  );
}
