"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { TeamLogo } from "@/components/TeamLogo";
import { shortConferenceName } from "@/lib/conferences";
import {
  ALL_BOWL_GAMES,
  BOWL_GAMES,
  PLAYOFF_GAMES,
  affiliationLabel,
  affiliationSlotCounts,
  assignBowlPick,
  bowlPickerTeams,
  bowlTieInFilters,
  bowlsForTieIn,
  bowlsMatchingQuery,
  clearAllBowlPicks,
  clearBowlPick,
  filledSlotCount,
  formatBowlDate,
  formatBowlWhen,
  matchLastYearTeam,
  picksForBowl,
  slotHasAffiliation,
  slotTieInLabel,
  type BowlAffiliation,
  type BowlGame,
  type BowlLastYear,
  type BowlPickerRow,
} from "@/lib/bowls";
import { teamFillColors } from "@/lib/team-colors";
import type { BowlPicks, Team } from "@/lib/types";

type Props = {
  teams: Team[];
  records: Map<string, { wins: number; losses: number }>;
  ranks?: Map<string, number>;
  picks: BowlPicks;
  onChange: (picks: BowlPicks) => void;
  search?: string;
};

type PickerTarget = { bowlId: string; slot: 0 | 1 };

export function BowlsTab({ teams, records, ranks, picks, onChange, search = "" }: Props) {
  const [picker, setPicker] = useState<PickerTarget | null>(null);
  const [tieIn, setTieIn] = useState<BowlAffiliation | null>(null);
  const teamsById = useMemo(() => new Map(teams.map((team) => [team.id, team])), [teams]);
  const filters = useMemo(() => bowlTieInFilters(), []);
  const playoffVisible = useMemo(
    () => bowlsMatchingQuery(PLAYOFF_GAMES, search),
    [search],
  );
  const playoffGroups = useMemo(() => groupByDate(playoffVisible), [playoffVisible]);
  const visible = useMemo(
    () => bowlsForTieIn(bowlsMatchingQuery(BOWL_GAMES, search), tieIn),
    [search, tieIn],
  );
  const groups = useMemo(() => groupByDate(visible), [visible]);
  const playoffFilled = filledSlotCount(picks, PLAYOFF_GAMES);
  const filled = filledSlotCount(picks);
  const anyFilled = playoffFilled + filled > 0;
  const pickerGame = picker ? ALL_BOWL_GAMES.find((game) => game.id === picker.bowlId) : null;
  const empty = playoffVisible.length === 0 && groups.length === 0;

  return (
    <div className="bowls-wrap">
      {playoffVisible.length ? (
        <>
          <section className="panel bowls-legend bowls-playoff-legend">
            <header className="panel-header">
              <div>
                <p className="eyebrow">2026-27 CFP</p>
                <h2>Playoff</h2>
                <p>
                  {playoffFilled}/22 slots filled · 11 games · first round on campus, then Fiesta,
                  Cotton, Peach, Rose, Orange, Sugar, and the title game. Last year shows the
                  bowl-entry record, not the bowl result.
                </p>
              </div>
              <button
                type="button"
                className="ghost-btn"
                disabled={!anyFilled}
                onClick={() => {
                  if (!confirm("Clear every bowl pick?")) return;
                  onChange(clearAllBowlPicks());
                }}
              >
                Clear all
              </button>
            </header>
          </section>
          {playoffGroups.map((group) => (
            <section key={`playoff-${group.date}`} className="bowls-day">
              <h3 className="bowls-day-label">{group.label}</h3>
              <div className="bowls-day-list">
                {group.bowls.map((game) => (
                  <BowlCard
                    key={game.id}
                    game={game}
                    teamsById={teamsById}
                    teams={teams}
                    records={records}
                    ranks={ranks}
                    picks={picks}
                    highlightAffiliation={null}
                    onPick={(slot) => setPicker({ bowlId: game.id, slot })}
                    onClear={(slot) => onChange(clearBowlPick(picks, game.id, slot))}
                  />
                ))}
              </div>
            </section>
          ))}
        </>
      ) : null}

      <section className="panel bowls-legend">
        <header className="panel-header">
          <div>
            <p className="eyebrow">2026-27 bowls</p>
            <h2>Conference bowls</h2>
            <p>
              {filled}/72 slots filled · 36 games · 6-win teams, including CFP participants. Last year
              shows the bowl-entry record, not the bowl result.
            </p>
          </div>
          {playoffVisible.length ? null : (
            <button
              type="button"
              className="ghost-btn"
              disabled={!anyFilled}
              onClick={() => {
                if (!confirm("Clear every bowl pick?")) return;
                onChange(clearAllBowlPicks());
              }}
            >
              Clear all
            </button>
          )}
        </header>
        <nav className="bowls-filters" aria-label="Conference tie-ins">
          <button
            type="button"
            className={tieIn == null ? "active" : ""}
            onClick={() => setTieIn(null)}
          >
            All
            <em>
              {filled}/72
            </em>
          </button>
          {filters.map((affiliation) => {
            const counts = affiliationSlotCounts(picks, affiliation);
            return (
              <button
                key={affiliation}
                type="button"
                className={tieIn === affiliation ? "active" : ""}
                onClick={() => setTieIn(affiliation)}
              >
                {affiliationLabel(affiliation)}
                <em>
                  {counts.filled}/{counts.total}
                </em>
              </button>
            );
          })}
        </nav>
      </section>

      {groups.length ? (
        groups.map((group) => (
          <section key={group.date} className="bowls-day">
            <h3 className="bowls-day-label">{group.label}</h3>
            <div className="bowls-day-list">
              {group.bowls.map((game) => (
                <BowlCard
                  key={game.id}
                  game={game}
                  teamsById={teamsById}
                  teams={teams}
                  records={records}
                  ranks={ranks}
                  picks={picks}
                  highlightAffiliation={tieIn}
                  onPick={(slot) => setPicker({ bowlId: game.id, slot })}
                  onClear={(slot) => onChange(clearBowlPick(picks, game.id, slot))}
                />
              ))}
            </div>
          </section>
        ))
      ) : empty ? (
        <p className="bowls-empty">No bowls match that search.</p>
      ) : (
        <p className="bowls-empty">No conference bowls match that search.</p>
      )}

      {picker && pickerGame ? (
        <BowlPickerDialog
          game={pickerGame}
          slot={picker.slot}
          teams={teams}
          records={records}
          picks={picks}
          onPick={(teamId) => {
            onChange(assignBowlPick(picks, pickerGame.id, picker.slot, teamId));
            setPicker(null);
          }}
          onClose={() => setPicker(null)}
        />
      ) : null}
    </div>
  );
}

function BowlCard({
  game,
  teamsById,
  teams,
  records,
  ranks,
  picks,
  highlightAffiliation,
  onPick,
  onClear,
}: {
  game: BowlGame;
  teamsById: Map<string, Team>;
  teams: Team[];
  records: Map<string, { wins: number; losses: number }>;
  ranks?: Map<string, number>;
  picks: BowlPicks;
  highlightAffiliation: BowlAffiliation | null;
  onPick: (slot: 0 | 1) => void;
  onClear: (slot: 0 | 1) => void;
}) {
  const slots = picksForBowl(picks, game.id);
  return (
    <article className="panel bowl-card">
      <header className="bowl-card-head">
        <div>
          <h3>{game.name}</h3>
          <p>{formatBowlWhen(game)}</p>
          <p className="bowl-venue">
            {game.stadium} · {game.city}
          </p>
        </div>
      </header>
      <div className="bowl-matchup">
        <BowlSlot
          game={game}
          slot={0}
          teamId={slots[0]}
          teamsById={teamsById}
          teams={teams}
          records={records}
          ranks={ranks}
          highlight={highlightAffiliation ? slotHasAffiliation(game.slots[0], highlightAffiliation) : false}
          onPick={() => onPick(0)}
          onClear={() => onClear(0)}
        />
        <span className="bowl-vs">vs</span>
        <BowlSlot
          game={game}
          slot={1}
          teamId={slots[1]}
          teamsById={teamsById}
          teams={teams}
          records={records}
          ranks={ranks}
          highlight={highlightAffiliation ? slotHasAffiliation(game.slots[1], highlightAffiliation) : false}
          onPick={() => onPick(1)}
          onClear={() => onClear(1)}
        />
      </div>
    </article>
  );
}

function BowlSlot({
  game,
  slot,
  teamId,
  teamsById,
  teams,
  records,
  ranks,
  highlight,
  onPick,
  onClear,
}: {
  game: BowlGame;
  slot: 0 | 1;
  teamId: string | null;
  teamsById: Map<string, Team>;
  teams: Team[];
  records: Map<string, { wins: number; losses: number }>;
  ranks?: Map<string, number>;
  highlight: boolean;
  onPick: () => void;
  onClear: () => void;
}) {
  const team = teamId ? teamsById.get(teamId) : undefined;
  const record = teamId ? records.get(teamId) : undefined;
  const rank = teamId ? ranks?.get(teamId) : undefined;
  const slotDef = game.slots[slot];
  const tieIn = slotTieInLabel(slotDef);
  const fill = team ? teamFillColors(team.color, team.alternateColor, team.id) : undefined;

  return (
    <div className={`bowl-slot-col${highlight ? " is-tie-in" : ""}`}>
      {team && fill ? (
        <div className="bowl-slot is-filled" style={fill}>
          <button type="button" className="bowl-slot-main" onClick={onPick}>
            <TeamLogo team={team} onFill={fill.backgroundColor} />
            <span className="bowl-slot-copy">
              <strong>
                {team.shortName}
                {rank != null ? <em>#{rank}</em> : null}
              </strong>
              <span>
                {record ? `${record.wins}-${record.losses}` : "0-0"} · {shortConferenceName(team.conference)}
              </span>
            </span>
          </button>
          <button
            type="button"
            className="bowl-slot-clear"
            onClick={onClear}
            aria-label={`Remove ${team.shortName}`}
          >
            ×
          </button>
        </div>
      ) : (
        <button type="button" className="bowl-slot is-empty" onClick={onPick}>
          <span className="bowl-slot-plus">+</span>
          <span className="bowl-slot-copy">
            <strong>Pick team</strong>
            <span>{tieIn}</span>
          </span>
        </button>
      )}
      <LastYearLine entry={slotDef.lastYear} predecessor={game.predecessor} teams={teams} />
    </div>
  );
}

function LastYearLine({
  entry,
  predecessor,
  teams,
}: {
  entry?: BowlLastYear;
  predecessor?: string;
  teams: Team[];
}) {
  if (!entry) {
    return <p className="bowl-last-year">No 2025 matchup</p>;
  }
  const team = matchLastYearTeam(entry, teams);
  const label = predecessor ? `Last year (${predecessor})` : "Last year";
  return (
    <p className="bowl-last-year">
      <span>{label}</span>
      {team ? <TeamLogo team={team} className="bowl-last-logo" /> : null}
      <strong>{team?.shortName ?? entry.name}</strong>
      <em>
        {entry.wins}-{entry.losses}
      </em>
    </p>
  );
}

function BowlPickerDialog({
  game,
  slot,
  teams,
  records,
  picks,
  onPick,
  onClose,
}: {
  game: BowlGame;
  slot: 0 | 1;
  teams: Team[];
  records: Map<string, { wins: number; losses: number }>;
  picks: BowlPicks;
  onPick: (teamId: string) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const slotDef = game.slots[slot];
  const tieIn = slotTieInLabel(slotDef);
  const currentId = picksForBowl(picks, game.id)[slot];
  const rows = useMemo(
    () => bowlPickerTeams(teams, records, picks, game, slot, showAll, query),
    [teams, records, picks, game, slot, showAll, query],
  );
  const tieInCount = useMemo(
    () => bowlPickerTeams(teams, records, picks, game, slot, false).length,
    [teams, records, picks, game, slot],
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
        className="modal-card bowl-picker"
        role="dialog"
        aria-modal="true"
        aria-labelledby="bowl-picker-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="modal-header">
          <div>
            <p className="eyebrow">Bowl pick</p>
            <h2 id="bowl-picker-title">{game.name}</h2>
            <p>
              {tieIn} slot · 6-win teams
              {currentId ? " · click another team to replace" : ""}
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
            placeholder="Search eligible teams"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <button
            type="button"
            className={`ghost-btn${showAll ? " is-on" : ""}`}
            onClick={() => setShowAll((value) => !value)}
          >
            {showAll ? "Showing all eligible" : "Tie-in only"}
          </button>
        </div>
        {!showAll && tieInCount === 0 ? (
          <p className="bowl-picker-empty">
            No eligible {tieIn} teams left.{" "}
            <button type="button" className="link-btn" onClick={() => setShowAll(true)}>
              Show all 6-win teams
            </button>
          </p>
        ) : null}
        {rows.length ? (
          <ul className="bowl-picker-list">
            {rows.map((row) => (
              <PickerRow
                key={row.team.id}
                row={row}
                selected={row.team.id === currentId}
                bowlName={bowlNameById(row.assignedBowlId)}
                onPick={onPick}
              />
            ))}
          </ul>
        ) : showAll || tieInCount > 0 ? (
          <p className="bowl-picker-empty">No matching 6-win teams.</p>
        ) : null}
      </div>
    </div>
  );
}

function PickerRow({
  row,
  selected,
  bowlName,
  onPick,
}: {
  row: BowlPickerRow;
  selected: boolean;
  bowlName: string | null;
  onPick: (teamId: string) => void;
}) {
  return (
    <li>
      <button
        type="button"
        className={`bowl-picker-row${selected ? " is-selected" : ""}`}
        onClick={() => onPick(row.team.id)}
      >
        <TeamLogo team={row.team} />
        <span className="bowl-slot-copy">
          <strong>{row.team.shortName}</strong>
          <span>
            {row.record.wins}-{row.record.losses} · {shortConferenceName(row.team.conference)}
            {bowlName && !selected ? ` · in ${bowlName}` : ""}
            {selected ? " · this slot" : ""}
            {!row.tieIn ? " · override" : ""}
          </span>
        </span>
      </button>
    </li>
  );
}

function bowlNameById(bowlId: string | null): string | null {
  if (!bowlId) return null;
  return ALL_BOWL_GAMES.find((game) => game.id === bowlId)?.name ?? bowlId;
}

function groupByDate(games: BowlGame[]): Array<{ date: string; label: string; bowls: BowlGame[] }> {
  const groups: Array<{ date: string; label: string; bowls: BowlGame[] }> = [];
  for (const game of games) {
    const last = groups[groups.length - 1];
    if (last && last.date === game.date) last.bowls.push(game);
    else groups.push({ date: game.date, label: formatBowlDate(game.date), bowls: [game] });
  }
  return groups;
}
