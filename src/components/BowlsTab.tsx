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
  bowlPickerTeams,
  bowlTieInFilters,
  bowlsForTieIn,
  bowlsMatchingQuery,
  clearAllBowlBoard,
  flaggedSlotCount,
  filledSlotCount,
  formatBowlDate,
  formatBowlWhen,
  matchLastYearTeam,
  picksForBowl,
  placeBowlPick,
  removeBowlPick,
  slotFlags,
  slotHasAffiliation,
  slotTieInLabel,
  toggleBowlCorrect,
  toggleBowlLock,
  type BowlAffiliation,
  type BowlBoard,
  type BowlGame,
  type BowlLastYear,
  type BowlPickerRow,
} from "@/lib/bowls";
import { teamFillColors } from "@/lib/team-colors";
import type { BowlFlags, BowlPicks, Team } from "@/lib/types";

type Props = {
  teams: Team[];
  records: Map<string, { wins: number; losses: number }>;
  ranks?: Map<string, number>;
  picks: BowlPicks;
  flags: BowlFlags;
  onChange: (next: BowlBoard) => void;
  search?: string;
};

type PickerTarget = { bowlId: string; slot: 0 | 1 };

export function BowlsTab({ teams, records, ranks, picks, flags, onChange, search = "" }: Props) {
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
  const playoffLocked = flaggedSlotCount(flags, "locked", PLAYOFF_GAMES);
  const playoffCorrect = flaggedSlotCount(flags, "correct", PLAYOFF_GAMES);
  const filled = filledSlotCount(picks);
  const locked = flaggedSlotCount(flags, "locked");
  const correct = flaggedSlotCount(flags, "correct");
  const anyFilled = playoffFilled + filled > 0;
  const pickerGame = picker ? ALL_BOWL_GAMES.find((game) => game.id === picker.bowlId) : null;
  const empty = playoffVisible.length === 0 && groups.length === 0;

  const openPicker = (bowlId: string, slot: 0 | 1) => {
    if (slotFlags(flags, bowlId, slot).locked) return;
    setPicker({ bowlId, slot });
  };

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
                  {playoffFilled}/22 slots filled · {playoffLocked} locked · {playoffCorrect}{" "}
                  correct · 11 games · first round on campus, then Fiesta, Cotton, Peach, Rose,
                  Orange, Sugar, and the title game. Lock when a team is officially selected;
                  Correct if your pick matched. Last year shows the bowl-entry record, not the
                  bowl result.
                </p>
              </div>
              <button
                type="button"
                className="ghost-btn"
                disabled={!anyFilled}
                onClick={() => {
                  if (!confirm("Clear every bowl pick?")) return;
                  onChange(clearAllBowlBoard());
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
                    flags={flags}
                    highlightAffiliation={null}
                    onPick={(slot) => openPicker(game.id, slot)}
                    onClear={(slot) => onChange(removeBowlPick(picks, flags, game.id, slot))}
                    onToggleLock={(slot) =>
                      onChange({ picks, flags: toggleBowlLock(picks, flags, game.id, slot) })
                    }
                    onToggleCorrect={(slot) =>
                      onChange({ picks, flags: toggleBowlCorrect(picks, flags, game.id, slot) })
                    }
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
              {filled}/72 slots filled · {locked} locked · {correct} correct · 36 games · 6-win
              teams, including CFP participants. Lock when a team is officially selected; Correct
              if your pick matched. Last year shows the bowl-entry record, not the bowl result.
            </p>
          </div>
          {playoffVisible.length ? null : (
            <button
              type="button"
              className="ghost-btn"
              disabled={!anyFilled}
              onClick={() => {
                if (!confirm("Clear every bowl pick?")) return;
                onChange(clearAllBowlBoard());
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
                  flags={flags}
                  highlightAffiliation={tieIn}
                  onPick={(slot) => openPicker(game.id, slot)}
                  onClear={(slot) => onChange(removeBowlPick(picks, flags, game.id, slot))}
                  onToggleLock={(slot) =>
                    onChange({ picks, flags: toggleBowlLock(picks, flags, game.id, slot) })
                  }
                  onToggleCorrect={(slot) =>
                    onChange({ picks, flags: toggleBowlCorrect(picks, flags, game.id, slot) })
                  }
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
          flags={flags}
          onPick={(teamId) => {
            onChange(placeBowlPick(picks, flags, pickerGame.id, picker.slot, teamId));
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
  flags,
  highlightAffiliation,
  onPick,
  onClear,
  onToggleLock,
  onToggleCorrect,
}: {
  game: BowlGame;
  teamsById: Map<string, Team>;
  teams: Team[];
  records: Map<string, { wins: number; losses: number }>;
  ranks?: Map<string, number>;
  picks: BowlPicks;
  flags: BowlFlags;
  highlightAffiliation: BowlAffiliation | null;
  onPick: (slot: 0 | 1) => void;
  onClear: (slot: 0 | 1) => void;
  onToggleLock: (slot: 0 | 1) => void;
  onToggleCorrect: (slot: 0 | 1) => void;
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
          locked={Boolean(slotFlags(flags, game.id, 0).locked)}
          correct={Boolean(slotFlags(flags, game.id, 0).correct)}
          highlight={highlightAffiliation ? slotHasAffiliation(game.slots[0], highlightAffiliation) : false}
          onPick={() => onPick(0)}
          onClear={() => onClear(0)}
          onToggleLock={() => onToggleLock(0)}
          onToggleCorrect={() => onToggleCorrect(0)}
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
          locked={Boolean(slotFlags(flags, game.id, 1).locked)}
          correct={Boolean(slotFlags(flags, game.id, 1).correct)}
          highlight={highlightAffiliation ? slotHasAffiliation(game.slots[1], highlightAffiliation) : false}
          onPick={() => onPick(1)}
          onClear={() => onClear(1)}
          onToggleLock={() => onToggleLock(1)}
          onToggleCorrect={() => onToggleCorrect(1)}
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
  locked,
  correct,
  highlight,
  onPick,
  onClear,
  onToggleLock,
  onToggleCorrect,
}: {
  game: BowlGame;
  slot: 0 | 1;
  teamId: string | null;
  teamsById: Map<string, Team>;
  teams: Team[];
  records: Map<string, { wins: number; losses: number }>;
  ranks?: Map<string, number>;
  locked: boolean;
  correct: boolean;
  highlight: boolean;
  onPick: () => void;
  onClear: () => void;
  onToggleLock: () => void;
  onToggleCorrect: () => void;
}) {
  const team = teamId ? teamsById.get(teamId) : undefined;
  const record = teamId ? records.get(teamId) : undefined;
  const rank = teamId ? ranks?.get(teamId) : undefined;
  const slotDef = game.slots[slot];
  const tieIn = slotTieInLabel(slotDef);
  const fill = team ? teamFillColors(team.color, team.alternateColor, team.id) : undefined;
  const slotClass = [
    "bowl-slot",
    team && fill ? "is-filled" : "",
    locked ? "is-locked" : "",
    correct ? "is-correct" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={`bowl-slot-col${highlight ? " is-tie-in" : ""}`}>
      {team && fill ? (
        <>
          <div className={slotClass} style={fill}>
            <button
              type="button"
              className={`bowl-slot-main${locked ? " is-locked" : ""}`}
              onClick={locked ? undefined : onPick}
              aria-disabled={locked}
            >
              <TeamLogo team={team} onFill={fill.backgroundColor} />
              <span className="bowl-slot-copy">
                <strong>
                  {team.shortName}
                  {rank != null ? <em>#{rank}</em> : null}
                  {locked ? <em className="bowl-slot-tag">Locked</em> : null}
                  {correct ? <em className="bowl-slot-tag is-correct">Correct</em> : null}
                </strong>
                <span>
                  {record ? `${record.wins}-${record.losses}` : "0-0"} · {shortConferenceName(team.conference)}
                </span>
              </span>
            </button>
            {locked ? null : (
              <button
                type="button"
                className="bowl-slot-clear"
                onClick={onClear}
                aria-label={`Remove ${team.shortName}`}
              >
                ×
              </button>
            )}
          </div>
          <div className="bowl-slot-marks" role="group" aria-label={`${team.shortName} bowl marks`}>
            <button
              type="button"
              className={`is-lock${locked ? " active" : ""}`}
              aria-pressed={locked}
              onClick={onToggleLock}
            >
              {locked ? "Locked" : "Lock"}
            </button>
            <button
              type="button"
              className={correct ? "active" : ""}
              aria-pressed={correct}
              onClick={onToggleCorrect}
            >
              Correct
            </button>
          </div>
        </>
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
  flags,
  onPick,
  onClose,
}: {
  game: BowlGame;
  slot: 0 | 1;
  teams: Team[];
  records: Map<string, { wins: number; losses: number }>;
  picks: BowlPicks;
  flags: BowlFlags;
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
    () => bowlPickerTeams(teams, records, picks, game, slot, showAll, query, flags),
    [teams, records, picks, game, slot, showAll, query, flags],
  );
  const tieInCount = useMemo(
    () => bowlPickerTeams(teams, records, picks, game, slot, false, "", flags).length,
    [teams, records, picks, game, slot, flags],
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
  const lockedElsewhere = row.locked && !selected;
  return (
    <li>
      <button
        type="button"
        className={`bowl-picker-row${selected ? " is-selected" : ""}${lockedElsewhere ? " is-locked" : ""}`}
        disabled={lockedElsewhere}
        onClick={() => onPick(row.team.id)}
      >
        <TeamLogo team={row.team} />
        <span className="bowl-slot-copy">
          <strong>
            {row.team.shortName}
            {row.locked ? <em className="bowl-slot-tag">Locked</em> : null}
          </strong>
          <span>
            {row.record.wins}-{row.record.losses} · {shortConferenceName(row.team.conference)}
            {bowlName && !selected ? ` · ${row.locked ? "locked in" : "in"} ${bowlName}` : ""}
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
