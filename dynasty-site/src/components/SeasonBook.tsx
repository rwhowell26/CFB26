"use client";

import { useEffect, useState } from "react";
import { DepthChartRead } from "@/components/DepthChartRead";
import { TrophyArt } from "@/components/TrophyArt";
import { CHART_POSITIONS, applyDepthRoster, chartGroups, nextDepth, shiftDepth } from "@/lib/depth-chart";
import {
  PLAYOFF_ROUNDS,
  TROPHY_CATALOG,
  addAward,
  addBookSeason,
  addPlayoffGame,
  addPlayoffYear,
  addRecord,
  addTrophy,
  applyScore,
  coachBoard,
  coachingTree,
  displayTrophies,
  focusSeason,
  formatMark,
  markVsCoach,
  markVsTeam,
  patchSeason,
  recordBoard,
  rosterColumns,
  seasonMark,
  seasonTitle,
  setOpponent,
  schedulePaint,
  schedulePlayoffs,
  winPct,
  type BookGame,
  type PlayoffGame,
  type RosterPlayer,
  type SeasonAward,
  type SeasonLog,
  type SeasonRecord,
  type SeasonStats,
} from "@/lib/book";
import type { CoachRole, DynastyState } from "@/lib/dynasty";
import { CONFERENCES, TEAMS, teamById } from "@/lib/teams";

type Update = (recipe: (state: DynastyState) => DynastyState) => void;

const TABS = [
  ["records", "Records"],
  ["teams", "Team records"],
  ["coaches", "Coaching records"],
  ["tree", "Coaching tree"],
  ["roster", "Roster management"],
  ["playoffs", "Playoffs"],
  ["history", "Roster history"],
  ["trophies", "Trophy case"],
] as const;

type Tab = (typeof TABS)[number][0];

const STATS: [keyof SeasonStats, string][] = [
  ["rank", "Offensive rank"],
  ["yards", "Total yards"],
  ["passing", "Passing yards"],
  ["rushing", "Rushing yards"],
  ["ppg", "Points per game"],
  ["passTd", "Pass TDs"],
  ["rushTd", "Rush TDs"],
  ["sacks", "Sacks"],
  ["fumbles", "Forced fumbles"],
  ["interceptions", "Interceptions"],
  ["pointsAllowed", "Points allowed"],
];

export function SeasonBook({ state, update }: { state: DynastyState; update: Update }) {
  const [tab, setTab] = useState<Tab>("records");
  const season = state.seasons[state.bookIndex] ?? state.seasons[0];

  const latest = state.bookIndex === state.seasons.length - 1;

  return (
    <>
    <div className="book-top">
      <div className="book-sheets" role="tablist" aria-label="Dynasty">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? "dynasty-chip on" : "dynasty-chip"}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="book-season-control">
        <label>
          Season
          <select
            aria-label="Season"
            value={String(state.bookIndex)}
            onChange={(event) => update((current) => focusSeason(current, Number(event.target.value)))}
          >
            {state.seasons.map((item, index) => (
              <option key={item.id} value={String(index)}>
                {item.year}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="ghost-btn" onClick={() => update(addBookSeason)}>
          Next season
        </button>
      </div>
    </div>
    <div className="book">
      <section className="book-banner" aria-label="This season">
        <p className="book-kicker">{season.year}</p>
        <h2>{seasonTitle(season)}</h2>
        <p className="book-record">
          Next season snapshots this roster, takes one year of eligibility off players who played, and brings in anyone marked for next year.
        </p>
        <div className="book-picks">
          <label>
            Team
            <select
              aria-label="Team"
              value={season.teamId}
              onChange={(event) =>
                update((current) => patchSeason(current, season.id, (item) => ({ ...item, teamId: event.target.value })))
              }
            >
              <option value="">Select a team</option>
              {CONFERENCES.map((conference) => (
                <optgroup key={conference} label={conference}>
                  {TEAMS.filter((item) => item.conference === conference).map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.full}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <label>
            Role
            <select
              aria-label="Role"
              value={season.role}
              onChange={(event) =>
                update((current) =>
                  patchSeason(current, season.id, (item) => ({ ...item, role: event.target.value as CoachRole })),
                )
              }
            >
              <option value="HC">HC</option>
              <option value="OC">OC</option>
              <option value="DC">DC</option>
            </select>
          </label>
          <YearField
            year={season.year}
            onChange={(year) => update((current) => patchSeason(current, season.id, (item) => ({ ...item, year })))}
          />
        </div>
      </section>

      {tab === "records" ? <RecordsTab state={state} seasonId={season.id} update={update} /> : null}
      {tab === "teams" ? <TeamBoard state={state} /> : null}
      {tab === "coaches" ? <CoachesTab state={state} /> : null}
      {tab === "tree" ? <TreeTab state={state} /> : null}
      {tab === "roster" ? <RosterTab state={state} season={season} archive={!latest} update={update} /> : null}
      {tab === "playoffs" ? <PlayoffsTab state={state} update={update} /> : null}
      {tab === "history" ? <HistoryTab state={state} update={update} /> : null}
      {tab === "trophies" ? <TrophyTab state={state} year={season.year} update={update} /> : null}
    </div>
    </>
  );
}

function RecordsTab({ state, seasonId, update }: { state: DynastyState; seasonId: string; update: Update }) {
  const season = state.seasons.find((item) => item.id === seasonId) ?? state.seasons[0];
  const [selectedId, setSelectedId] = useState(season.games[0]?.id ?? "");
  const selected = season.games.find((game) => game.id === selectedId) ?? season.games[0];
  const mark = seasonMark(season);
  const teamMark = selected ? markVsTeam(state.seasons, selected) : { wins: 0, losses: 0 };
  const coachMark = selected ? markVsCoach(state.seasons, selected.opponentCoach) : { wins: 0, losses: 0 };

  const patch = (recipe: (season: SeasonLog) => SeasonLog) => {
    update((current) => patchSeason(current, season.id, recipe));
  };

  return (
    <div className="book-stack">
      <div className="book-schedule">
        <section className="panel" aria-label="Schedule">
          <div className="panel-header">
            <h2>Schedule</h2>
            <p>
              {formatMark(mark.overall)} overall, {formatMark(mark.conference)} conference. Enter the score as yours, then theirs. The result fills in from that. CFP games also show on the Playoffs tab.
            </p>
          </div>
          <div className="book-table-wrap">
            <table className="book-table">
              <thead>
                <tr>
                  <th>Week</th>
                  <th>Site</th>
                  <th>Opponent</th>
                  <th>Coach</th>
                  <th>Score</th>
                  <th>Result</th>
                  <th>Conf</th>
                </tr>
              </thead>
              <tbody>
                {season.games.map((game) => (
                  <GameRow
                    key={game.id}
                    game={game}
                    selected={game.id === selected?.id}
                    onSelect={() => setSelectedId(game.id)}
                    onChange={(recipe) =>
                      patch((item) => ({
                        ...item,
                        games: item.games.map((row) => (row.id === game.id ? recipe(row) : row)),
                      }))
                    }
                  />
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <aside className="panel book-history" aria-live="polite" aria-label="History against this opponent">
          <h2>History</h2>
          {selected && selected.opponentId !== "bye" && (selected.opponent || selected.opponentCoach) ? (
            <>
              <p className="book-kicker">vs {selected.opponent || "this team"}</p>
              <p className="book-mark">{formatMark(teamMark)}</p>
              <p className="book-kicker">vs {selected.opponentCoach.trim() || "this coach"}</p>
              <p className="book-mark">{selected.opponentCoach.trim() ? formatMark(coachMark) : "Add the coach"}</p>
              <p>Counted from every logged score, including this one once the result is set.</p>
            </>
          ) : (
            <p>Select a game. A score updates your record against that team and that coach.</p>
          )}
        </aside>
      </div>

      <section className="panel" aria-label="Offense and defense">
        <div className="panel-header">
          <h2>Offense and defense</h2>
        </div>
        <div className="book-stats">
          {STATS.map(([key, label]) => (
            <Stat
              key={key}
              label={label}
              value={season.stats[key]}
              onChange={(value) => patch((item) => ({ ...item, stats: { ...item.stats, [key]: value } }))}
            />
          ))}
        </div>
      </section>

      <section className="panel" aria-label="Records">
        <div className="panel-header">
          <h2>Records</h2>
          <p>One blank line to start. Add the ones you care about.</p>
        </div>
        <ul className="book-record-edit">
          {season.records.map((record) => (
            <li key={record.id}>
              <input
                aria-label="Record"
                placeholder="Record"
                value={record.label}
                onChange={(event) => setRecord(patch, record.id, { label: event.target.value })}
              />
              <input
                aria-label="Record player"
                placeholder="Player"
                value={record.player}
                onChange={(event) => setRecord(patch, record.id, { player: event.target.value })}
              />
              <input
                aria-label="Record value"
                placeholder="Value"
                value={record.value}
                onChange={(event) => setRecord(patch, record.id, { value: event.target.value })}
              />
            </li>
          ))}
        </ul>
        <button type="button" className="ghost-btn" onClick={() => update((current) => addRecord(current, season.id))}>
          Add record
        </button>
      </section>

      <section className="panel" aria-label="Awards">
        <div className="panel-header">
          <h2>Awards</h2>
          <p>Anything you add here shows up in the trophy case.</p>
        </div>
        <ul className="book-awards">
          {season.awards.map((award) => (
            <li key={award.id}>
              <input
                aria-label="Award"
                placeholder="Award"
                value={award.honor}
                onChange={(event) => setAward(patch, award.id, { honor: event.target.value })}
              />
              <input
                aria-label="Award winner"
                placeholder="Player"
                value={award.player}
                onChange={(event) => setAward(patch, award.id, { player: event.target.value })}
              />
            </li>
          ))}
        </ul>
        <button type="button" className="ghost-btn" onClick={() => update((current) => addAward(current, season.id))}>
          Add award
        </button>
      </section>

      <section className="panel" aria-label="Staff">
        <div className="panel-header">
          <h2>Staff</h2>
        </div>
        <StaffFields role="HC" name={season.hc} next={season.hcNext} onName={(hc) => patch((item) => ({ ...item, hc }))} onNext={(hcNext) => patch((item) => ({ ...item, hcNext }))} />
        <StaffFields role="OC" name={season.oc} next={season.ocNext} onName={(oc) => patch((item) => ({ ...item, oc }))} onNext={(ocNext) => patch((item) => ({ ...item, ocNext }))} />
        <StaffFields role="DC" name={season.dc} next={season.dcNext} onName={(dc) => patch((item) => ({ ...item, dc }))} onNext={(dcNext) => patch((item) => ({ ...item, dcNext }))} />
      </section>

      <section className="panel" aria-label="Depth chart">
        <div className="panel-header">
          <h2>Depth chart</h2>
          <p>The roster for this season, in depth order. Change players in Roster management.</p>
        </div>
        <DepthSummary players={rosterForSeason(state, season)} />
      </section>
    </div>
  );
}

function GameRow({
  game,
  selected,
  onSelect,
  onChange,
}: {
  game: BookGame;
  selected: boolean;
  onSelect: () => void;
  onChange: (recipe: (game: BookGame) => BookGame) => void;
}) {
  const opponent = teamById(game.opponentId);
  const paint = opponent ? schedulePaint(opponent) : null;
  return (
    <tr
      className={selected ? "book-row-team book-row-on" : paint ? "book-row-team" : undefined}
      style={paint ? { background: paint.background, color: paint.color, ["--row-ink" as string]: paint.color } : undefined}
      onFocusCapture={onSelect}
    >
      <th scope="row">{game.label}</th>
      <td>
        <select aria-label={`Site, ${game.label}`} value={game.site} onChange={(event) => onChange((row) => ({ ...row, site: event.target.value as BookGame["site"] }))}>
          <option value="">—</option>
          <option value="vs">vs</option>
          <option value="at">at</option>
        </select>
      </td>
      <td>
        <select aria-label={`Opponent, ${game.label}`} value={game.opponentId} onChange={(event) => onChange((row) => setOpponent(row, event.target.value))}>
          <option value="">Opponent</option>
          <option value="bye">Bye</option>
          {CONFERENCES.map((conference) => (
            <optgroup key={conference} label={conference}>
              {TEAMS.filter((item) => item.conference === conference).map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </td>
      <td>
        <input
          aria-label={`Opposing coach, ${game.label}`}
          placeholder="Coach"
          value={game.opponentCoach}
          disabled={game.opponentId === "bye"}
          onChange={(event) => onChange((row) => ({ ...row, opponentCoach: event.target.value }))}
        />
      </td>
      <td>
        <input
          aria-label={`Score, ${game.label}`}
          placeholder="us-them"
          value={game.score}
          disabled={game.opponentId === "bye"}
          onChange={(event) => onChange((row) => applyScore(row, event.target.value))}
        />
      </td>
      <td className={game.result === "W" ? "book-win" : game.result === "L" ? "book-loss" : undefined}>{game.result}</td>
      <td>
        <input
          type="checkbox"
          aria-label={`Conference game, ${game.label}`}
          checked={game.conference}
          onChange={(event) => onChange((row) => ({ ...row, conference: event.target.checked }))}
        />
      </td>
    </tr>
  );
}

function TeamBoard({ state }: { state: DynastyState }) {
  const columns = recordBoard(state.seasons);
  return (
    <section className="panel" aria-label="Record against each team">
      <div className="panel-header">
        <h2>Against each team</h2>
        <p>All-time record from every logged score, across every season. A conference stays 0-0 until you play someone in it.</p>
      </div>
      <div className="book-records">
        {columns.map((column) => (
          <div key={column.conference} className="book-record-col">
            <h3>
              {column.conference} <span>{formatMark(column)}</span>
            </h3>
            <ul>
              {column.schools.map((school) => (
                <li key={school.name}>
                  <i style={{ background: school.primary }} aria-hidden />
                  <span>{school.name}</span>
                  <strong>{formatMark(school)}</strong>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

function CoachesTab({ state }: { state: DynastyState }) {
  const lines = coachBoard(state.seasons);
  return (
    <section className="panel" aria-label="Coaching records">
      <div className="panel-header">
        <h2>Coaching records</h2>
        <p>Your record against each opposing coach, from the scores on the schedule.</p>
      </div>
      {lines.length === 0 ? <p>Log a score and a coach to start this list.</p> : null}
      <div className="book-table-wrap">
        <table className="book-table">
          <thead>
            <tr>
              <th>Coach</th>
              <th>School</th>
              <th>W</th>
              <th>L</th>
              <th>Pct</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line) => (
              <tr key={line.name}>
                <th scope="row">{line.name}</th>
                <td>{line.school}</td>
                <td>{line.wins}</td>
                <td>{line.losses}</td>
                <td>{winPct(line)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function TreeTab({ state }: { state: DynastyState }) {
  const tree = coachingTree(state.seasons);
  return (
    <section className="panel" aria-label="Coaching tree">
      <div className="panel-header">
        <h2>Coaching tree</h2>
        <p>Each season is a column. Names come from the staff lines on that season.</p>
      </div>
      <div className="book-table-wrap">
        <table className="book-table book-tree">
          <thead>
            <tr>
              <th>Role</th>
              {tree.years.map((year, index) => (
                <th key={`${year}-${index}`}>{year}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tree.rows.map((row) => (
              <tr key={row.role}>
                <th scope="row">{row.role}</th>
                {row.cells.map((cell, index) => (
                  <td key={`${row.role}-${index}`}>
                    <strong>{cell.name || "—"}</strong>
                    <span>{cell.post}</span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function RosterTab({ state, season, archive, update }: { state: DynastyState; season: SeasonLog; archive: boolean; update: Update }) {
  if (archive) {
    const snapshot = state.rosterHistory.find((item) => item.year === season.year);
    const players = snapshot?.players ?? [];
    const patchSaved = (id: string, recipe: (player: RosterPlayer) => RosterPlayer) => {
      update((currentState) => ({
        ...currentState,
        rosterHistory: currentState.rosterHistory.map((item) =>
          item.year === season.year ? { ...item, players: item.players.map((player) => (player.id === id ? recipe(player) : player)) } : item,
        ),
      }));
    };
    return (
      <div className="book-stack">
        <section className="panel" aria-label={`${season.year} roster`}>
          <div className="panel-header">
            <h2>{season.year} roster</h2>
            <p>Depth chart for this season, with NIL and years of eligibility left.</p>
          </div>
          <RosterTable
            players={players}
            onChange={patchSaved}
            onRemove={(id) =>
              update((currentState) => ({
                ...currentState,
                rosterHistory: currentState.rosterHistory.map((item) =>
                  item.year === season.year ? { ...item, players: item.players.filter((player) => player.id !== id) } : item,
                ),
              }))
            }
            onShift={(id, direction) =>
              update((currentState) => ({
                ...currentState,
                rosterHistory: currentState.rosterHistory.map((item) =>
                  item.year === season.year ? { ...item, players: shiftDepth(item.players, id, direction) } : item,
                ),
              }))
            }
            onAdd={(position) =>
              update((currentState) => {
                const history = currentState.rosterHistory.some((item) => item.year === season.year)
                  ? currentState.rosterHistory
                  : [...currentState.rosterHistory, { year: season.year, players: [] }];
                return {
                  ...currentState,
                  rosterHistory: history.map((item) =>
                    item.year === season.year ? { ...item, players: [...item.players, blankPlayer(position, nextDepth(item.players, position))] } : item,
                  ),
                };
              })
            }
          />
        </section>
        <DepthChartRead
          existing={players}
          onApply={(incoming) => update((current) => applyDepthRoster(current, { kind: "year", year: season.year }, incoming))}
        />
      </div>
    );
  }

  const current = state.roster.filter((player) => !player.committedNext);
  const incoming = state.roster.filter((player) => player.committedNext);
  const patchPlayer = (id: string, recipe: (player: RosterPlayer) => RosterPlayer) => {
    update((currentState) => ({
      ...currentState,
      roster: currentState.roster.map((player) => (player.id === id ? recipe(player) : player)),
    }));
  };

  return (
    <div className="book-stack">
      <section className="panel" aria-label="Current roster">
        <div className="panel-header">
          <h2>Roster</h2>
          <p>Full depth chart by position, with NIL and years of eligibility left. Eligibility drops by one when you advance the season.</p>
        </div>
        <RosterTable
          players={current}
          onChange={patchPlayer}
          onRemove={(id) => update((currentState) => ({ ...currentState, roster: currentState.roster.filter((player) => player.id !== id) }))}
          onShift={(id, direction) => update((currentState) => ({ ...currentState, roster: shiftDepth(currentState.roster, id, direction) }))}
          onAdd={(position) =>
            update((currentState) => ({
              ...currentState,
              roster: [...currentState.roster, blankPlayer(position, nextDepth(currentState.roster.filter((player) => !player.committedNext), position))],
            }))
          }
        />
      </section>

      <section className="panel" aria-label="Next season">
        <div className="panel-header">
          <h2>Committed for next season</h2>
          <p>Recruits and portal players stay off the current roster until you hit Next season.</p>
        </div>
        <RosterTable
          players={incoming}
          onChange={patchPlayer}
          onRemove={(id) => update((currentState) => ({ ...currentState, roster: currentState.roster.filter((player) => player.id !== id) }))}
          onShift={(id, direction) => update((currentState) => ({ ...currentState, roster: shiftDepth(currentState.roster, id, direction) }))}
          onAdd={(position, portal) =>
            update((currentState) => ({
              ...currentState,
              roster: [
                ...currentState.roster,
                { ...blankPlayer(position, nextDepth(currentState.roster.filter((player) => player.committedNext), position)), committedNext: true, portal: portal === true },
              ],
            }))
          }
          committed
        />
      </section>

      <DepthChartRead existing={current} onApply={(incoming) => update((currentState) => applyDepthRoster(currentState, { kind: "live" }, incoming))} />
    </div>
  );
}

function blankPlayer(position: string, depth: number): RosterPlayer {
  return {
    id: crypto.randomUUID(),
    position,
    name: "",
    nil: "",
    overall: "",
    seasonsLeft: null,
    depth,
    committedNext: false,
    portal: false,
  };
}

function rosterForSeason(state: DynastyState, season: SeasonLog): RosterPlayer[] {
  const latest = state.seasons[state.seasons.length - 1];
  if (latest?.id === season.id) return state.roster.filter((player) => !player.committedNext);
  return state.rosterHistory.find((item) => item.year === season.year)?.players ?? [];
}

function DepthSummary({ players }: { players: RosterPlayer[] }) {
  const groups = chartGroups(players);
  if (groups.length === 0) return <p>Nobody on this depth chart yet.</p>;
  return (
    <div className="book-year-cols">
      {groups.map((group) => (
        <div key={group.position}>
          <h3>{group.position}</h3>
          <ul className="book-depth-list">
            {group.players.map((player) => (
              <li key={player.id}>
                <span>
                  {player.depth}. {player.name || "Unnamed"}
                  {player.overall ? ` · ${player.overall}` : ""}
                  {player.nil ? ` · NIL ${player.nil}` : ""}
                  {player.seasonsLeft != null ? ` · ${player.seasonsLeft} yr` : ""}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function RosterTable({
  players,
  onChange,
  onRemove,
  onShift,
  onAdd,
  committed = false,
}: {
  players: RosterPlayer[];
  onChange: (id: string, recipe: (player: RosterPlayer) => RosterPlayer) => void;
  onRemove: (id: string) => void;
  onShift: (id: string, direction: -1 | 1) => void;
  onAdd: (position: string, portal?: boolean) => void;
  committed?: boolean;
}) {
  const [position, setPosition] = useState("QB");
  const groups = chartGroups(players);
  return (
    <>
      {groups.length === 0 ? <p>Nobody on this depth chart yet.</p> : null}
      {groups.length > 0 ? (
        <div className="book-table-wrap">
          <table className="book-table">
            <thead>
              <tr>
                <th>Depth</th>
                <th>Pos</th>
                <th>Player</th>
                <th>NIL</th>
                <th>OVR</th>
                <th>Years left</th>
                {committed ? <th>Portal</th> : null}
                <th></th>
              </tr>
            </thead>
            {groups.map((group) => (
              <tbody key={group.position}>
                <tr>
                  <th colSpan={committed ? 8 : 7} scope="colgroup">
                    {group.position}
                  </th>
                </tr>
                {group.players.map((player) => (
                  <tr key={player.id}>
                    <td>{player.depth}</td>
                    <td>
                      <select
                        aria-label={`Position for ${player.name || "player"}`}
                        value={player.position}
                        onChange={(event) => {
                          const next = event.target.value;
                          onChange(player.id, (item) => ({ ...item, position: next, depth: nextDepth(players.filter((other) => other.id !== player.id), next) }));
                        }}
                      >
                        {((CHART_POSITIONS as readonly string[]).includes(player.position)
                          ? CHART_POSITIONS
                          : [player.position, ...CHART_POSITIONS]
                        ).map((spot) => (
                          <option key={spot} value={spot}>
                            {spot}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input aria-label={`Name for ${player.position}`} value={player.name} placeholder="Player" onChange={(event) => onChange(player.id, (item) => ({ ...item, name: event.target.value }))} />
                    </td>
                    <td>
                      <input aria-label={`NIL for ${player.name || "player"}`} value={player.nil} placeholder="NIL" onChange={(event) => onChange(player.id, (item) => ({ ...item, nil: event.target.value }))} />
                    </td>
                    <td>
                      <input aria-label={`Overall for ${player.name || "player"}`} value={player.overall} placeholder="OVR" onChange={(event) => onChange(player.id, (item) => ({ ...item, overall: event.target.value }))} />
                    </td>
                    <td>
                      <input
                        aria-label={`Years left for ${player.name || "player"}`}
                        inputMode="numeric"
                        value={player.seasonsLeft ?? ""}
                        placeholder="—"
                        onChange={(event) => {
                          const raw = event.target.value;
                          if (raw === "") {
                            onChange(player.id, (item) => ({ ...item, seasonsLeft: null }));
                            return;
                          }
                          if (!/^\d$/.test(raw)) return;
                          onChange(player.id, (item) => ({ ...item, seasonsLeft: Number(raw) }));
                        }}
                      />
                    </td>
                    {committed ? (
                      <td>
                        <input
                          type="checkbox"
                          aria-label={`Portal for ${player.name || "player"}`}
                          checked={player.portal}
                          onChange={(event) => onChange(player.id, (item) => ({ ...item, portal: event.target.checked }))}
                        />
                      </td>
                    ) : null}
                    <td>
                      <div className="top-actions">
                        <button type="button" className="ghost-btn" aria-label={`Move ${player.name || player.position} up`} onClick={() => onShift(player.id, -1)}>
                          Up
                        </button>
                        <button type="button" className="ghost-btn" aria-label={`Move ${player.name || player.position} down`} onClick={() => onShift(player.id, 1)}>
                          Down
                        </button>
                        <button type="button" className="ghost-btn" onClick={() => onRemove(player.id)}>
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      ) : null}
      <div className="top-actions">
        <label>
          Position
          <select aria-label={committed ? "Commit position" : "Add position"} value={position} onChange={(event) => setPosition(event.target.value)}>
            {CHART_POSITIONS.map((spot) => (
              <option key={spot} value={spot}>
                {spot}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="ghost-btn" onClick={() => onAdd(position, false)}>
          {committed ? "Add recruit" : "Add player"}
        </button>
        {committed ? (
          <button type="button" className="ghost-btn" onClick={() => onAdd(position, true)}>
            Add portal player
          </button>
        ) : null}
      </div>
    </>
  );
}

function PlayoffsTab({ state, update }: { state: DynastyState; update: Update }) {
  const [year, setYear] = useState(String(state.seasons[state.bookIndex]?.year ?? 2027));
  const brackets = schedulePlayoffs(state);
  return (
    <div className="book-stack">
      <section className="panel" aria-label="Playoffs">
        <div className="panel-header">
          <h2>Playoffs</h2>
          <p>CFP games from a season show up here with the school, the opponent, and the score. Add a year only for other games.</p>
        </div>
        <div className="top-actions">
          <label>
            Year
            <input
              aria-label="Playoff year"
              inputMode="numeric"
              value={year}
              onChange={(event) => {
                if (/^\d{0,4}$/.test(event.target.value)) setYear(event.target.value);
              }}
            />
          </label>
          <button
            type="button"
            className="ghost-btn"
            onClick={() => {
              const parsed = Number(year);
              if (parsed < 2000 || parsed > 2100) return;
              update((current) => addPlayoffYear(current, parsed));
            }}
          >
            Add playoff year
          </button>
        </div>
        {brackets.length === 0 ? <p>No playoff games yet.</p> : null}
      </section>
      {brackets.map((bracket) => (
        <section key={bracket.id} className="panel" aria-label={`${bracket.year} playoff`}>
          <div className="panel-header">
            <h2>{bracket.year}</h2>
          </div>
          <div className="book-table-wrap">
            <table className="book-table">
              <thead>
                <tr>
                  <th>Round</th>
                  <th>Seed</th>
                  <th>Team</th>
                  <th>Score</th>
                  <th>Seed</th>
                  <th>Team</th>
                  <th>Score</th>
                </tr>
              </thead>
              <tbody>
                {bracket.games.map((game) =>
                  game.fromSchedule ? (
                    <tr key={game.id}>
                      <th scope="row">{game.round}</th>
                      <td>{game.seedA}</td>
                      <td>{game.teamA}</td>
                      <td>{game.scoreA}</td>
                      <td>{game.seedB}</td>
                      <td>{game.teamB}</td>
                      <td>{game.scoreB}</td>
                    </tr>
                  ) : (
                    <tr key={game.id}>
                      <td>
                        <select
                          aria-label={`Round, ${bracket.year}`}
                          value={game.round}
                          onChange={(event) => setPlayoff(update, bracket.manualId, game.id, { round: event.target.value })}
                        >
                          {PLAYOFF_ROUNDS.map((round) => (
                            <option key={round} value={round}>
                              {round}
                            </option>
                          ))}
                        </select>
                      </td>
                      {(["seedA", "teamA", "scoreA", "seedB", "teamB", "scoreB"] as const).map((key) => (
                        <td key={key}>
                          <input
                            aria-label={`${key}, ${bracket.year}`}
                            value={game[key]}
                            onChange={(event) => setPlayoff(update, bracket.manualId, game.id, { [key]: event.target.value })}
                          />
                        </td>
                      ))}
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
          <button type="button" className="ghost-btn" onClick={() => update((current) => addPlayoffGame(current, bracket.year))}>
            Add game
          </button>
        </section>
      ))}
    </div>
  );
}

function HistoryTab({ state, update }: { state: DynastyState; update: Update }) {
  const columns = rosterColumns(state);
  return (
    <section className="panel" aria-label="Roster history">
      <div className="panel-header">
        <h2>Roster history</h2>
        <p>The current roster and anyone committed for next season. A past season stays as it was when you moved on.</p>
      </div>
      <div className="book-year-cols">
        {columns.map((column) => (
          <div key={column.key}>
            <h3>{column.title}</h3>
            {column.players.length === 0 ? <p>Nobody on this roster yet.</p> : null}
            <ul className="book-depth-list">
              {column.players.map((player) => (
                <li key={player.id}>
                  <input
                    aria-label={`${column.title} position`}
                    value={player.position}
                    onChange={(event) => setColumnPlayer(update, column, player.id, { position: event.target.value })}
                  />
                  <input
                    aria-label={`${column.title} player`}
                    value={player.name}
                    onChange={(event) => setColumnPlayer(update, column, player.id, { name: event.target.value })}
                  />
                  <input
                    aria-label={`${column.title} overall`}
                    value={player.overall}
                    onChange={(event) => setColumnPlayer(update, column, player.id, { overall: event.target.value })}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

function TrophyTab({ state, year, update }: { state: DynastyState; year: number; update: Update }) {
  const trophies = displayTrophies(state);
  const [choice, setChoice] = useState(`${TROPHY_CATALOG[4].kind}:${TROPHY_CATALOG[4].title}`);
  const [player, setPlayer] = useState("");
  const picked = TROPHY_CATALOG.find((item) => `${item.kind}:${item.title}` === choice) ?? TROPHY_CATALOG[0];
  return (
    <section className="panel" aria-label="Trophy case">
      <div className="panel-header">
        <h2>Trophy case</h2>
        <p>Title wins and awards from a season land here. Add a trophy only when it was not logged on that season.</p>
      </div>
      <div className="top-actions">
        <label>
          Trophy
          <select aria-label="Trophy type" value={choice} onChange={(event) => setChoice(event.target.value)}>
            {TROPHY_CATALOG.map((item) => (
              <option key={`${item.kind}:${item.title}`} value={`${item.kind}:${item.title}`}>
                {item.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Player
          <input aria-label="Trophy player" value={player} placeholder="Optional" onChange={(event) => setPlayer(event.target.value)} />
        </label>
        <button
          type="button"
          className="ghost-btn"
          onClick={() => {
            update((current) => addTrophy(current, { year, kind: picked.kind, title: picked.title, player: player.trim() }));
            setPlayer("");
          }}
        >
          Add trophy
        </button>
      </div>
      {trophies.length === 0 ? <p>The case is empty.</p> : null}
      <ul className="trophy-grid">
        {trophies.map((trophy) => (
          <li key={trophy.id}>
            <TrophyArt kind={trophy.kind} title={trophy.title} />
            <strong>{trophy.title}</strong>
            <span>
              {trophy.year}
              {trophy.player ? ` · ${trophy.player}` : ""}
            </span>
            {trophy.id.startsWith("auto-") ? null : (
              <button
                type="button"
                className="ghost-btn"
                onClick={() => update((current) => ({ ...current, trophies: current.trophies.filter((item) => item.id !== trophy.id) }))}
              >
                Remove
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function YearField({ year, onChange }: { year: number; onChange: (year: number) => void }) {
  const [text, setText] = useState(String(year));
  useEffect(() => setText(String(year)), [year]);
  return (
    <label>
      Year
      <input
        inputMode="numeric"
        aria-label="Season year"
        value={text}
        onChange={(event) => {
          const next = event.target.value;
          if (!/^\d{0,4}$/.test(next)) return;
          setText(next);
          const parsed = Number(next);
          if (next.length === 4 && parsed >= 2000 && parsed <= 2100) onChange(parsed);
        }}
      />
    </label>
  );
}

function Stat({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="dynasty-field">
      <span>{label}</span>
      <input value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function StaffFields({
  role,
  name,
  next,
  onName,
  onNext,
}: {
  role: string;
  name: string;
  next: string;
  onName: (value: string) => void;
  onNext: (value: string) => void;
}) {
  return (
    <div className="book-staff">
      <label>
        {role}
        <input aria-label={role} value={name} placeholder="Name" onChange={(event) => onName(event.target.value)} />
      </label>
      <label>
        Next job
        <input aria-label={`${role} next job`} value={next} placeholder="Next job" onChange={(event) => onNext(event.target.value)} />
      </label>
    </div>
  );
}

function setRecord(patch: (recipe: (season: SeasonLog) => SeasonLog) => void, id: string, record: Partial<SeasonRecord>) {
  patch((season) => ({ ...season, records: season.records.map((item) => (item.id === id ? { ...item, ...record } : item)) }));
}

function setAward(patch: (recipe: (season: SeasonLog) => SeasonLog) => void, id: string, award: Partial<SeasonAward>) {
  patch((season) => ({ ...season, awards: season.awards.map((item) => (item.id === id ? { ...item, ...award } : item)) }));
}

function setPlayoff(update: Update, yearId: string, gameId: string, patch: Partial<PlayoffGame>) {
  update((current) => ({
    ...current,
    playoffs: current.playoffs.map((year) =>
      year.id === yearId ? { ...year, games: year.games.map((game) => (game.id === gameId ? { ...game, ...patch } : game)) } : year,
    ),
  }));
}

function setColumnPlayer(
  update: Update,
  column: { year: number; live: boolean },
  id: string,
  patch: Partial<RosterPlayer>,
) {
  if (column.live) {
    update((current) => ({
      ...current,
      roster: current.roster.map((player) => (player.id === id ? { ...player, ...patch } : player)),
    }));
    return;
  }
  setHistoryPlayer(update, column.year, id, patch);
}

function setHistoryPlayer(update: Update, year: number, id: string, patch: Partial<RosterPlayer>) {
  update((current) => ({
    ...current,
    rosterHistory: current.rosterHistory.map((snapshot) =>
      snapshot.year === year
        ? { ...snapshot, players: snapshot.players.map((player) => (player.id === id ? { ...player, ...patch } : player)) }
        : snapshot,
    ),
  }));
}
