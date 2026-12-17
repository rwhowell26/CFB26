"use client";

import { useEffect, useRef, useState } from "react";
import { DepthChartRead } from "@/components/DepthChartRead";
import { TrophyArt } from "@/components/TrophyArt";
import { CHART_POSITIONS, applyDepthRoster, chartGroups, nextDepth, shiftDepth } from "@/lib/depth-chart";
import {
  PLAYOFF_ROUNDS,
  TROPHY_CATALOG,
  addAward,
  addBookSeason,
  playersOutOfEligibility,
  addPlayoffGame,
  addPlayoffYear,
  addRecord,
  addRecruit,
  addTrophy,
  applyScore,
  coachBoard,
  coachingTree,
  displayTrophies,
  eligibilityNote,
  eligibilityText,
  focusSeason,
  formatMark,
  markDeparture,
  markVsCoach,
  markVsTeam,
  patchPlayerStory,
  patchSeason,
  playerHappened,
  playerOrigin,
  recordBoard,
  recruitingBoard,
  rosterColumns,
  seasonCoachName,
  seasonHeader,
  seasonMark,
  setOpponent,
  schedulePaint,
  schedulePlayoffs,
  winPct,
  type BookGame,
  type Departure,
  type DraftChoice,
  type PlayoffGame,
  type RosterPlayer,
  type SeasonAward,
  type SeasonLog,
  type SeasonRecord,
  type SeasonStats,
} from "@/lib/book";
import type { CoachRole, DynastyState } from "@/lib/dynasty";
import { CONFERENCES, TEAMS, teamById, teamLogoUrl, type CollegeTeam } from "@/lib/teams";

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
  const [leaving, setLeaving] = useState<RosterPlayer[] | null>(null);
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
        <button
          type="button"
          className="ghost-btn"
          onClick={() => {
            const finished = playersOutOfEligibility(state.roster);
            if (finished.length === 0) {
              setLeaving(null);
              update(addBookSeason);
              return;
            }
            setLeaving(finished);
          }}
        >
          Next season
        </button>
      </div>
    </div>
    {leaving ? (
      <EligibilityExit
        players={leaving}
        onCancel={() => setLeaving(null)}
        onAdvance={(marks) => {
          setLeaving(null);
          update((current) => addBookSeason(current, marks));
        }}
      />
    ) : null}
    <div className="book">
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
  const header = seasonHeader(season);
  const teamMark = selected ? markVsTeam(state.seasons, selected) : { wins: 0, losses: 0 };
  const coachMark = selected ? markVsCoach(state.seasons, selected.opponentCoach) : { wins: 0, losses: 0 };

  const patch = (recipe: (season: SeasonLog) => SeasonLog) => {
    update((current) => patchSeason(current, season.id, recipe));
  };

  return (
    <div className="book-stack">
      <section className="book-banner" aria-label="This season">
        <dl className="book-header-facts">
          <div>
            <dt>Team</dt>
            <dd>{header.team}</dd>
          </div>
          <div>
            <dt>Record</dt>
            <dd>{header.record}</dd>
          </div>
          <div>
            <dt>Coach</dt>
            <dd>{header.coach || "—"}</dd>
          </div>
          <div>
            <dt>Year</dt>
            <dd>{header.year}</dd>
          </div>
        </dl>
        <div className="book-picks">
          <label>
            Team
            <select
              aria-label="Team"
              value={season.teamId}
              onChange={(event) => patch((item) => ({ ...item, teamId: event.target.value }))}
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
              onChange={(event) => patch((item) => ({ ...item, role: event.target.value as CoachRole }))}
            >
              <option value="HC">HC</option>
              <option value="OC">OC</option>
              <option value="DC">DC</option>
            </select>
          </label>
          <label>
            Coach
            <input
              aria-label="Coach name"
              placeholder="Coach"
              value={seasonCoachName(season)}
              onChange={(event) => {
                const name = event.target.value;
                patch((item) => {
                  if (item.role === "OC") return { ...item, oc: name };
                  if (item.role === "DC") return { ...item, dc: name };
                  return { ...item, hc: name };
                });
              }}
            />
          </label>
          <YearField year={season.year} onChange={(year) => patch((item) => ({ ...item, year }))} />
        </div>
      </section>
      <div className="book-schedule">
        <section className="panel" aria-label="Schedule">
          <div className="panel-header">
            <h2>Schedule</h2>
            <p>
              {formatMark(mark.overall)} overall, {formatMark(mark.conference)} conference. The schedule runs through week 14. Mark a bye on a week you do not play. Enter the score as yours, then theirs. The result fills in from that. CFP games also show on the Playoffs tab.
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
        <div className="book-opponent">
          <TeamMenu
            label={`Opponent, ${game.label}`}
            value={game.opponentId}
            onChange={(opponentId) => onChange((row) => setOpponent(row, opponentId))}
          />
          {game.label.startsWith("Week ") ? (
            <button
              type="button"
              className={game.opponentId === "bye" ? "primary-btn" : "ghost-btn"}
              aria-pressed={game.opponentId === "bye"}
              onClick={() => onChange((row) => setOpponent(row, row.opponentId === "bye" ? "" : "bye"))}
            >
              Bye
            </button>
          ) : null}
        </div>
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

function TeamLogo({ team }: { team: CollegeTeam }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span className="team-logo team-logo-fallback" aria-hidden>
        {team.name.slice(0, 1)}
      </span>
    );
  }
  return (
    <img
      className="team-logo"
      src={teamLogoUrl(team.id)}
      alt=""
      width={22}
      height={22}
      onError={() => setFailed(true)}
    />
  );
}

function TeamMenu({ label, value, onChange }: { label: string; value: string; onChange: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState({ top: 0, left: 0, width: 220 });
  const root = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const team = teamById(value);
  const paint = team ? schedulePaint(team) : null;
  const placeMenu = () => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPlace({ top: rect.bottom + 4, left: rect.left, width: Math.max(rect.width, 220) });
  };
  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    placeMenu();
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", placeMenu);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", placeMenu);
    };
  }, [open]);
  return (
    <div className="team-menu" ref={root}>
      <button
        ref={buttonRef}
        type="button"
        className="team-menu-button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        style={paint ? { background: paint.background, color: paint.color } : undefined}
        onClick={() => setOpen((current) => !current)}
      >
        {team ? <TeamLogo team={team} /> : null}
        <span>{team ? team.name : "Opponent"}</span>
      </button>
      {open ? (
        <div className="team-menu-list" role="listbox" aria-label={label} style={{ top: place.top, left: place.left, width: place.width }}>
          <button type="button" role="option" aria-selected={value === ""} onClick={() => { onChange(""); setOpen(false); }}>
            Opponent
          </button>
          {CONFERENCES.map((conference) => (
            <div key={conference}>
              <p>{conference}</p>
              {TEAMS.filter((item) => item.conference === conference).map((item) => {
                const colors = schedulePaint(item);
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={item.id === value}
                    style={{ background: colors.background, color: colors.color }}
                    onClick={() => {
                      onChange(item.id);
                      setOpen(false);
                    }}
                  >
                    <TeamLogo team={item} />
                    {item.name}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      ) : null}
    </div>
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
            <p>Depth chart for this season, with NIL and years remaining after that season. Zero means it was his last season, unless he was redshirting.</p>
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
            onLeave={(id, departure) => update((currentState) => markDeparture(currentState, id, departure))}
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
          <p>
            Full depth chart by position, with NIL and years remaining. Years remaining count only seasons after this one. Zero means this season is his last, unless he is redshirting. A redshirt this year does not use a year. Mark a redshirt he already used, or that you are redshirting him this year. Left records a transfer or a draft pick before the season rolls.
          </p>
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
          onLeave={(id, departure) => update((currentState) => markDeparture(currentState, id, departure))}
        />
      </section>

      <section className="panel" aria-label="Next season">
        <div className="panel-header">
          <h2>Committed for next season</h2>
          <p>High school recruits and transfer-portal players stay off the current roster until you hit Next season. A portal player keeps the school he came from.</p>
        </div>
        <RosterTable
          players={incoming}
          onChange={patchPlayer}
          onRemove={(id) => update((currentState) => ({ ...currentState, roster: currentState.roster.filter((player) => player.id !== id) }))}
          onShift={(id, direction) => update((currentState) => ({ ...currentState, roster: shiftDepth(currentState.roster, id, direction) }))}
          onAdd={(position, kind) => update((currentState) => addRecruit(currentState, position, kind ?? "high-school"))}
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
    redshirt: "none",
    depth,
    committedNext: false,
    portal: false,
    fromSchool: "",
    classYear: null,
    departure: null,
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
                  {eligibilityText(player) ? ` · ${eligibilityText(player)}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

const DRAFT_ROUNDS = ["1", "2", "3", "4", "5", "6", "7"] as const;

function EligibilityExit({
  players,
  onCancel,
  onAdvance,
}: {
  players: RosterPlayer[];
  onCancel: () => void;
  onAdvance: (marks: DraftChoice[]) => void;
}) {
  const [marks, setMarks] = useState<Record<string, { drafted: boolean; round: string }>>(() =>
    Object.fromEntries(players.map((player) => [player.id, { drafted: false, round: DRAFT_ROUNDS[0] }])),
  );
  return (
    <section className="panel" aria-label="Players out of eligibility">
      <div className="panel-header">
        <h2>Out of eligibility</h2>
        <p>These players have no years remaining, so this season was their last. Mark each as drafted or not, then open next season.</p>
      </div>
      <div className="book-table-wrap">
        <table className="book-table">
          <thead>
            <tr>
              <th>Player</th>
              <th>Pos</th>
              <th>Draft</th>
              <th>Round</th>
            </tr>
          </thead>
          <tbody>
            {players.map((player) => {
              const mark = marks[player.id] ?? { drafted: false, round: DRAFT_ROUNDS[0] };
              return (
                <tr key={player.id}>
                  <td>{player.name || "Unnamed"}</td>
                  <td>{player.position}</td>
                  <td>
                    <select
                      aria-label={`Draft result for ${player.name || player.position}`}
                      value={mark.drafted ? "drafted" : "not"}
                      onChange={(event) =>
                        setMarks((current) => ({
                          ...current,
                          [player.id]: { ...mark, drafted: event.target.value === "drafted" },
                        }))
                      }
                    >
                      <option value="not">Not drafted</option>
                      <option value="drafted">Drafted</option>
                    </select>
                  </td>
                  <td>
                    <select
                      aria-label={`Draft round for ${player.name || player.position}`}
                      value={mark.round}
                      disabled={!mark.drafted}
                      onChange={(event) =>
                        setMarks((current) => ({
                          ...current,
                          [player.id]: { ...mark, round: event.target.value },
                        }))
                      }
                    >
                      {DRAFT_ROUNDS.map((round) => (
                        <option key={round} value={round}>
                          Round {round}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="top-actions">
        <button
          type="button"
          className="primary-btn"
          onClick={() =>
            onAdvance(
              players.map((player) => ({
                playerId: player.id,
                drafted: marks[player.id]?.drafted ?? false,
                round: marks[player.id]?.round ?? DRAFT_ROUNDS[0],
              })),
            )
          }
        >
          Advance season
        </button>
        <button type="button" className="ghost-btn" onClick={onCancel}>
          Stay on this season
        </button>
      </div>
    </section>
  );
}

function RosterTable({
  players,
  onChange,
  onRemove,
  onShift,
  onAdd,
  onLeave,
  committed = false,
}: {
  players: RosterPlayer[];
  onChange: (id: string, recipe: (player: RosterPlayer) => RosterPlayer) => void;
  onRemove: (id: string) => void;
  onShift: (id: string, direction: -1 | 1) => void;
  onAdd: (position: string, kind?: "high-school" | "portal") => void;
  onLeave?: (id: string, departure: Departure) => void;
  committed?: boolean;
}) {
  const [position, setPosition] = useState("QB");
  const [leavingId, setLeavingId] = useState<string | null>(null);
  const groups = chartGroups(players);
  const columns = 9;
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
                <th>Years remaining</th>
                <th>Redshirt</th>
                <th>Came from</th>
                <th></th>
              </tr>
            </thead>
            {groups.map((group) => (
              <tbody key={group.position}>
                <tr>
                  <th colSpan={columns} scope="colgroup">
                    {group.position}
                  </th>
                </tr>
                {group.players.map((player) => (
                  <PlayerRow
                    key={player.id}
                    player={player}
                    players={players}
                    committed={committed}
                    leaving={leavingId === player.id}
                    onChange={onChange}
                    onRemove={onRemove}
                    onShift={onShift}
                    onLeave={onLeave}
                    onStartLeave={() => setLeavingId(player.id)}
                    onCancelLeave={() => setLeavingId(null)}
                    onSaveLeave={(departure) => {
                      onLeave?.(player.id, departure);
                      setLeavingId(null);
                    }}
                  />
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
        {committed ? (
          <>
            <button type="button" className="ghost-btn" onClick={() => onAdd(position, "high-school")}>
              Add high school recruit
            </button>
            <button type="button" className="ghost-btn" onClick={() => onAdd(position, "portal")}>
              Add portal player
            </button>
          </>
        ) : (
          <button type="button" className="ghost-btn" onClick={() => onAdd(position)}>
            Add player
          </button>
        )}
      </div>
    </>
  );
}

function PlayerRow({
  player,
  players,
  committed,
  leaving,
  onChange,
  onRemove,
  onShift,
  onLeave,
  onStartLeave,
  onCancelLeave,
  onSaveLeave,
}: {
  player: RosterPlayer;
  players: RosterPlayer[];
  committed: boolean;
  leaving: boolean;
  onChange: (id: string, recipe: (player: RosterPlayer) => RosterPlayer) => void;
  onRemove: (id: string) => void;
  onShift: (id: string, direction: -1 | 1) => void;
  onLeave?: (id: string, departure: Departure) => void;
  onStartLeave: () => void;
  onCancelLeave: () => void;
  onSaveLeave: (departure: Departure) => void;
}) {
  return (
    <>
      <tr>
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
            {((CHART_POSITIONS as readonly string[]).includes(player.position) ? CHART_POSITIONS : [player.position, ...CHART_POSITIONS]).map((spot) => (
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
          <div className="book-from">
            <input
              aria-label={`Years remaining after this season for ${player.name || "player"}`}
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
            {eligibilityNote(player) ? <span>{eligibilityNote(player)}</span> : null}
          </div>
        </td>
        <td>
          <select
            aria-label={`Redshirt for ${player.name || "player"}`}
            value={player.redshirt}
            onChange={(event) => {
              const redshirt = event.target.value === "used" || event.target.value === "this-year" ? event.target.value : "none";
              onChange(player.id, (item) => ({ ...item, redshirt }));
            }}
          >
            <option value="none">Has redshirt</option>
            <option value="used">Already used</option>
            <option value="this-year">Redshirting this year</option>
          </select>
        </td>
        <td>
          {committed ? (
            <div className="book-from">
              <select
                aria-label={`Recruit path for ${player.name || "player"}`}
                value={player.portal ? "portal" : "high-school"}
                onChange={(event) => onChange(player.id, (item) => ({ ...item, portal: event.target.value === "portal", fromSchool: event.target.value === "portal" ? item.fromSchool : "" }))}
              >
                <option value="high-school">High school</option>
                <option value="portal">Transfer portal</option>
              </select>
              {player.portal ? (
                <SchoolSelect label={`School ${player.name || "player"} transferred from`} value={player.fromSchool} onChange={(fromSchool) => onChange(player.id, (item) => ({ ...item, fromSchool }))} />
              ) : null}
            </div>
          ) : player.portal ? (
            <SchoolSelect label={`School ${player.name || "player"} transferred from`} value={player.fromSchool} onChange={(fromSchool) => onChange(player.id, (item) => ({ ...item, fromSchool }))} />
          ) : player.classYear != null ? (
            "High school"
          ) : (
            "—"
          )}
        </td>
        <td>
          <div className="top-actions">
            <button type="button" className="ghost-btn" aria-label={`Move ${player.name || player.position} up`} onClick={() => onShift(player.id, -1)}>
              Up
            </button>
            <button type="button" className="ghost-btn" aria-label={`Move ${player.name || player.position} down`} onClick={() => onShift(player.id, 1)}>
              Down
            </button>
            {onLeave ? (
              <button type="button" className="ghost-btn" aria-label={`Record why ${player.name || "player"} left`} onClick={onStartLeave}>
                Left
              </button>
            ) : null}
            <button type="button" className="ghost-btn" onClick={() => onRemove(player.id)}>
              Remove
            </button>
          </div>
        </td>
      </tr>
      {leaving && onLeave ? (
        <tr>
          <td colSpan={9}>
            <LeaveForm name={player.name || "player"} onCancel={onCancelLeave} onSave={onSaveLeave} />
          </td>
        </tr>
      ) : null}
    </>
  );
}

function LeaveForm({ name, onCancel, onSave }: { name: string; onCancel: () => void; onSave: (departure: Departure) => void }) {
  const [why, setWhy] = useState<"school" | "draft">("school");
  const [school, setSchool] = useState("");
  const [round, setRound] = useState<string>(DRAFT_ROUNDS[0]);
  return (
    <div className="top-actions">
      <label>
        Why {name} left
        <select aria-label={`Why ${name} left`} value={why} onChange={(event) => setWhy(event.target.value === "draft" ? "draft" : "school")}>
          <option value="school">Transferred to a school</option>
          <option value="draft">Drafted</option>
        </select>
      </label>
      {why === "school" ? (
        <SchoolSelect label={`School ${name} transferred to`} value={school} onChange={setSchool} />
      ) : (
        <label>
          Round
          <select aria-label={`Draft round for ${name}`} value={round} onChange={(event) => setRound(event.target.value)}>
            {DRAFT_ROUNDS.map((item) => (
              <option key={item} value={item}>
                Round {item}
              </option>
            ))}
          </select>
        </label>
      )}
      <button
        type="button"
        className="ghost-btn"
        onClick={() => {
          if (why === "school") {
            if (!school) return;
            onSave({ kind: "school", school });
            return;
          }
          onSave({ kind: "draft", round });
        }}
      >
        Save
      </button>
      <button type="button" className="ghost-btn" onClick={onCancel}>
        Cancel
      </button>
    </div>
  );
}

function SchoolSelect({ label, value, onChange }: { label: string; value: string; onChange: (school: string) => void }) {
  const match = TEAMS.find((team) => team.full === value || team.name === value);
  return (
    <select
      aria-label={label}
      value={match?.id ?? (value ? "custom" : "")}
      onChange={(event) => {
        const team = teamById(event.target.value);
        onChange(team?.name ?? "");
      }}
    >
      <option value="">School</option>
      {value && !match ? <option value="custom">{value}</option> : null}
      {CONFERENCES.map((conference) => (
        <optgroup key={conference} label={conference}>
          {TEAMS.filter((team) => team.conference === conference).map((team) => (
            <option key={team.id} value={team.id}>
              {team.name}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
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
  const classes = recruitingBoard(state);
  return (
    <div className="book-stack">
      <section className="panel" aria-label="Recruiting classes">
        <div className="panel-header">
          <h2>Recruiting classes</h2>
          <p>Each class stays here, including the school a portal player came from and what happened after he left.</p>
        </div>
        {classes.length === 0 ? <p>No recruiting class yet. Add a high school recruit or a portal player in Roster management.</p> : null}
        <div className="book-year-cols">
          {classes.map((group) => (
            <div key={group.key}>
              <h3>{group.title}</h3>
              <ul className="book-depth-list">
                {group.players.map((player) => (
                  <li key={player.id}>
                    <strong>{player.name || "Unnamed"}</strong>
                    <span>
                      {player.position}
                      {playerOrigin(player) ? ` · ${playerOrigin(player)}` : ""}
                    </span>
                    <span>{playerHappened(player)}</span>
                    {eligibilityText(player) ? <span>{eligibilityText(player)}</span> : null}
                    {player.portal ? (
                      <SchoolSelect
                        label={`School ${player.name || "player"} transferred from`}
                        value={player.fromSchool}
                        onChange={(fromSchool) => update((current) => patchPlayerStory(current, player.id, (item) => ({ ...item, fromSchool, portal: true })))}
                      />
                    ) : null}
                    {player.departure?.kind === "school" ? (
                      <SchoolSelect
                        label={`School ${player.name || "player"} transferred to`}
                        value={player.departure.school}
                        onChange={(school) =>
                          update((current) => patchPlayerStory(current, player.id, (item) => ({ ...item, departure: { kind: "school", school } })))
                        }
                      />
                    ) : null}
                    {player.departure?.kind === "draft" ? (
                      <select
                        aria-label={`Draft round for ${player.name || "player"}`}
                        value={player.departure.round}
                        onChange={(event) =>
                          update((current) => patchPlayerStory(current, player.id, (item) => ({ ...item, departure: { kind: "draft", round: event.target.value } })))
                        }
                      >
                        {DRAFT_ROUNDS.map((round) => (
                          <option key={round} value={round}>
                            Round {round}
                          </option>
                        ))}
                      </select>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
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
                    {playerOrigin(player) ? <span>{playerOrigin(player)}</span> : null}
                    {eligibilityText(player) ? <span>{eligibilityText(player)}</span> : null}
                    {player.departure ? <span>{playerHappened(player)}</span> : null}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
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
