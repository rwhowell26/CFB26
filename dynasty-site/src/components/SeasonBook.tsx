"use client";

import { useEffect, useState } from "react";
import {
  addAward,
  addBookSeason,
  addCoachMark,
  coachingTree,
  focusSeason,
  formatMark,
  patchSeason,
  recordBoard,
  seasonMark,
  seasonTitle,
  type BookGame,
  type DepthSlot,
  type SeasonAward,
  type SeasonLeader,
  type SeasonStats,
} from "@/lib/book";
import type { CoachRole, DynastyState } from "@/lib/dynasty";
import { CONFERENCES, TEAMS, teamById } from "@/lib/teams";

type Update = (recipe: (state: DynastyState) => DynastyState) => void;

const SHEETS = [
  ["season", "Season"],
  ["records", "Records"],
  ["coaches", "Coach records"],
  ["tree", "Coaching tree"],
] as const;

type Sheet = (typeof SHEETS)[number][0];

export function SeasonBook({ state, update }: { state: DynastyState; update: Update }) {
  const [sheet, setSheet] = useState<Sheet>("season");
  const season = state.seasons[state.bookIndex] ?? state.seasons[0];
  const team = teamById(season.teamId);
  const mark = seasonMark(season);

  return (
    <div className="book">
      <div className="book-years" role="tablist" aria-label="Seasons">
        {state.seasons.map((item, index) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={index === state.bookIndex}
            className={index === state.bookIndex ? "dynasty-chip on" : "dynasty-chip"}
            onClick={() => update((current) => focusSeason(current, index))}
          >
            {item.year}
          </button>
        ))}
        <button type="button" className="ghost-btn" onClick={() => update(addBookSeason)}>
          Add season
        </button>
      </div>

      <section className="book-banner" aria-label="This season">
        <p className="book-kicker">{season.year}</p>
        <h2>{seasonTitle(season)}</h2>
        <div className="book-picks">
          <label>
            Team
            <select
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
          <YearField
            year={season.year}
            onChange={(year) => update((current) => patchSeason(current, season.id, (item) => ({ ...item, year })))}
          />
          <label>
            Role
            <select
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
          <label>
            Coach
            <input
              value={state.coach}
              placeholder="Your name"
              onChange={(event) => update((current) => ({ ...current, coach: event.target.value }))}
            />
          </label>
        </div>
        <p className="book-record">
          {team ? `${team.conference}. ` : "Colors follow the team you pick for this season. "}
          {formatMark(mark.overall)} overall, {formatMark(mark.conference)} in conference.
        </p>
      </section>

      <div className="book-sheets" role="tablist" aria-label="Sheets">
        {SHEETS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={sheet === id}
            className={sheet === id ? "dynasty-chip on" : "dynasty-chip"}
            onClick={() => setSheet(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {sheet === "season" ? <SeasonSheet state={state} update={update} /> : null}
      {sheet === "records" ? <RecordsSheet state={state} /> : null}
      {sheet === "coaches" ? <CoachesSheet state={state} update={update} /> : null}
      {sheet === "tree" ? <TreeSheet state={state} /> : null}
    </div>
  );
}

function SeasonSheet({ state, update }: { state: DynastyState; update: Update }) {
  const season = state.seasons[state.bookIndex] ?? state.seasons[0];
  const patch = (recipe: (item: (typeof state.seasons)[number]) => (typeof state.seasons)[number]) =>
    update((current) => patchSeason(current, season.id, recipe));

  return (
    <div className="book-sheet">
      <section className="panel" aria-label="Schedule">
        <div className="panel-header">
          <h2>Schedule</h2>
        </div>
        <div className="book-table-wrap">
          <table className="book-table">
            <thead>
              <tr>
                <th>Week</th>
                <th>Site</th>
                <th>Date</th>
                <th>Opponent</th>
                <th>Score</th>
                <th>Result</th>
                <th>Conf</th>
              </tr>
            </thead>
            <tbody>
              {season.games.map((game) => (
                <tr key={game.id}>
                  <th scope="row">{game.label}</th>
                  <td>
                    <select
                      aria-label={`${game.label} site`}
                      value={game.site}
                      onChange={(event) => setGame(patch, game.id, { site: event.target.value as BookGame["site"] })}
                    >
                      <option value=""> </option>
                      <option value="vs">vs</option>
                      <option value="at">at</option>
                    </select>
                  </td>
                  <td>
                    <input
                      type="date"
                      aria-label={`${game.label} date`}
                      value={game.date}
                      onChange={(event) => setGame(patch, game.id, { date: event.target.value })}
                    />
                  </td>
                  <td>
                    <input
                      aria-label={`${game.label} opponent`}
                      value={game.opponent}
                      placeholder="Opponent"
                      onChange={(event) => setGame(patch, game.id, { opponent: event.target.value })}
                    />
                  </td>
                  <td>
                    <input
                      aria-label={`${game.label} score`}
                      value={game.score}
                      placeholder="0-0"
                      onChange={(event) => setGame(patch, game.id, { score: event.target.value })}
                    />
                  </td>
                  <td>
                    <select
                      aria-label={`${game.label} result`}
                      value={game.result}
                      onChange={(event) => setGame(patch, game.id, { result: event.target.value as BookGame["result"] })}
                    >
                      <option value=""> </option>
                      <option value="W">W</option>
                      <option value="L">L</option>
                    </select>
                  </td>
                  <td>
                    <input
                      type="checkbox"
                      aria-label={`${game.label} conference game`}
                      checked={game.conference}
                      onChange={(event) => setGame(patch, game.id, { conference: event.target.checked })}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="book-side">
        <section className="panel" aria-label="Team stats">
          <div className="panel-header">
            <h2>Overall offense</h2>
          </div>
          <div className="book-stats">
            <Stat label="Rank" value={season.stats.rank} onChange={(rank) => setStat(patch, { rank })} />
            <Stat label="Yards" value={season.stats.yards} onChange={(yards) => setStat(patch, { yards })} />
            <Stat label="Passing" value={season.stats.passing} onChange={(passing) => setStat(patch, { passing })} />
            <Stat label="Rushing" value={season.stats.rushing} onChange={(rushing) => setStat(patch, { rushing })} />
            <Stat label="PPG" value={season.stats.ppg} onChange={(ppg) => setStat(patch, { ppg })} />
            <Stat label="Pass TDs" value={season.stats.passTd} onChange={(passTd) => setStat(patch, { passTd })} />
            <Stat label="Rush TDs" value={season.stats.rushTd} onChange={(rushTd) => setStat(patch, { rushTd })} />
          </div>
          <h3 className="book-subhead">Defense</h3>
          <div className="book-stats">
            <Stat label="Sacks" value={season.stats.sacks} onChange={(sacks) => setStat(patch, { sacks })} />
            <Stat label="Fumbles" value={season.stats.fumbles} onChange={(fumbles) => setStat(patch, { fumbles })} />
            <Stat label="Interceptions" value={season.stats.interceptions} onChange={(interceptions) => setStat(patch, { interceptions })} />
            <Stat label="PPG allowed" value={season.stats.pointsAllowed} onChange={(pointsAllowed) => setStat(patch, { pointsAllowed })} />
          </div>
        </section>

        <section className="panel" aria-label="Season leaders">
          <div className="panel-header">
            <h2>Season leaders</h2>
          </div>
          <ul className="book-leaders">
            {season.leaders.map((leader) => (
              <li key={leader.id}>
                <input
                  aria-label="Leader category"
                  value={leader.category}
                  onChange={(event) => setLeader(patch, leader.id, { category: event.target.value })}
                />
                <input
                  aria-label={`${leader.category} player`}
                  value={leader.player}
                  placeholder="Player"
                  onChange={(event) => setLeader(patch, leader.id, { player: event.target.value })}
                />
                <input
                  aria-label={`${leader.category} value`}
                  value={leader.value}
                  placeholder="Total"
                  onChange={(event) => setLeader(patch, leader.id, { value: event.target.value })}
                />
                <input
                  aria-label={`${leader.category} scope`}
                  value={leader.scope}
                  placeholder="Team"
                  onChange={(event) => setLeader(patch, leader.id, { scope: event.target.value })}
                />
              </li>
            ))}
          </ul>
        </section>

        <section className="panel" aria-label="Awards">
          <div className="panel-header">
            <h2>Awards</h2>
          </div>
          <ul className="book-awards">
            {season.awards.map((award) => (
              <li key={award.id}>
                <input
                  aria-label="Award"
                  value={award.honor}
                  onChange={(event) => setAward(patch, award.id, { honor: event.target.value })}
                />
                <input
                  aria-label={`${award.honor || "Award"} player`}
                  value={award.player}
                  placeholder="Player"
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
          <StaffFields
            role="HC"
            name={season.hc}
            next={season.hcNext}
            onName={(hc) => patch((item) => ({ ...item, hc }))}
            onNext={(hcNext) => patch((item) => ({ ...item, hcNext }))}
          />
          <StaffFields
            role="OC"
            name={season.oc}
            next={season.ocNext}
            onName={(oc) => patch((item) => ({ ...item, oc }))}
            onNext={(ocNext) => patch((item) => ({ ...item, ocNext }))}
          />
          <StaffFields
            role="DC"
            name={season.dc}
            next={season.dcNext}
            onName={(dc) => patch((item) => ({ ...item, dc }))}
            onNext={(dcNext) => patch((item) => ({ ...item, dcNext }))}
          />
        </section>
      </div>

      <section className="panel book-depth" aria-label="Depth chart">
        <div className="panel-header">
          <h2>Depth chart</h2>
        </div>
        <div className="book-depth-cols">
          <DepthList title="Offense" slots={season.offense} onChange={(id, patchSlot) => setDepth(patch, "offense", id, patchSlot)} />
          <DepthList title="Defense" slots={season.defense} onChange={(id, patchSlot) => setDepth(patch, "defense", id, patchSlot)} />
        </div>
      </section>
    </div>
  );
}

function RecordsSheet({ state }: { state: DynastyState }) {
  const columns = recordBoard(state.seasons);
  return (
    <section className="panel" aria-label="Records">
      <div className="panel-header">
        <h2>Records</h2>
        <p>Wins and losses against each school, counted from the schedule. A conference stays at 0-0 until you log one.</p>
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

function CoachesSheet({ state, update }: { state: DynastyState; update: Update }) {
  return (
    <section className="panel" aria-label="Coach records">
      <div className="panel-header">
        <h2>Coach records</h2>
        <p>Your record against each opposing coach. Nothing is filled in.</p>
      </div>
      <ul className="book-coaches">
        {state.coachMarks.map((coach) => (
          <li key={coach.id}>
            <input
              aria-label="Opposing coach"
              value={coach.name}
              placeholder="Coach"
              onChange={(event) => setCoach(update, coach.id, { name: event.target.value })}
            />
            <input
              aria-label="Coach school"
              value={coach.school}
              placeholder="School"
              onChange={(event) => setCoach(update, coach.id, { school: event.target.value })}
            />
            <input
              aria-label="Wins against coach"
              inputMode="numeric"
              value={coach.wins}
              onChange={(event) => setCoach(update, coach.id, { wins: tally(event.target.value) })}
            />
            <input
              aria-label="Losses against coach"
              inputMode="numeric"
              value={coach.losses}
              onChange={(event) => setCoach(update, coach.id, { losses: tally(event.target.value) })}
            />
          </li>
        ))}
      </ul>
      <button type="button" className="ghost-btn" onClick={() => update(addCoachMark)}>
        Add coach
      </button>
    </section>
  );
}

function TreeSheet({ state }: { state: DynastyState }) {
  const tree = coachingTree(state.seasons);
  return (
    <section className="panel" aria-label="Coaching tree">
      <div className="panel-header">
        <h2>Coaching tree</h2>
        <p>Each season is a column. Names come from the staff lines on that season’s sheet.</p>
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
      <label className="dynasty-field">
        <span>{role}</span>
        <input value={name} placeholder="Name" aria-label={`${role} name`} onChange={(event) => onName(event.target.value)} />
      </label>
      <label className="dynasty-field">
        <span>Next</span>
        <input value={next} placeholder="Next job" aria-label={`${role} next job`} onChange={(event) => onNext(event.target.value)} />
      </label>
    </div>
  );
}

function DepthList({
  title,
  slots,
  onChange,
}: {
  title: string;
  slots: DepthSlot[];
  onChange: (id: string, patch: Partial<DepthSlot>) => void;
}) {
  return (
    <div>
      <h3 className="book-subhead">{title}</h3>
      <ul className="book-depth-list">
        {slots.map((slot, index) => (
          <li key={slot.id}>
            <span>{slot.position || "\u00a0"}</span>
            <input
              aria-label={`${title} ${slot.position || "player"} ${index + 1} number`}
              value={slot.number}
              placeholder="#"
              onChange={(event) => onChange(slot.id, { number: event.target.value.replace(/[^\d]/g, "").slice(0, 3) })}
            />
            <input
              aria-label={`${title} ${slot.position || "player"} ${index + 1} name`}
              value={slot.name}
              placeholder="Name"
              onChange={(event) => onChange(slot.id, { name: event.target.value })}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

function setGame(patch: Patch, id: string, game: Partial<BookGame>) {
  patch((season) => ({
    ...season,
    games: season.games.map((item) => (item.id === id ? { ...item, ...game } : item)),
  }));
}

function setStat(patch: Patch, stats: Partial<SeasonStats>) {
  patch((season) => ({ ...season, stats: { ...season.stats, ...stats } }));
}

function setLeader(patch: Patch, id: string, leader: Partial<SeasonLeader>) {
  patch((season) => ({
    ...season,
    leaders: season.leaders.map((item) => (item.id === id ? { ...item, ...leader } : item)),
  }));
}

function setAward(patch: Patch, id: string, award: Partial<SeasonAward>) {
  patch((season) => ({
    ...season,
    awards: season.awards.map((item) => (item.id === id ? { ...item, ...award } : item)),
  }));
}

function setDepth(patch: Patch, side: "offense" | "defense", id: string, slot: Partial<DepthSlot>) {
  patch((season) => ({
    ...season,
    [side]: season[side].map((item) => (item.id === id ? { ...item, ...slot } : item)),
  }));
}

function setCoach(update: Update, id: string, coach: Partial<DynastyState["coachMarks"][number]>) {
  update((current) => ({
    ...current,
    coachMarks: current.coachMarks.map((item) => (item.id === id ? { ...item, ...coach } : item)),
  }));
}

function tally(raw: string): number {
  if (!/^\d+$/.test(raw)) return 0;
  return Math.min(99, Number(raw));
}

type Patch = (recipe: (season: DynastyState["seasons"][number]) => DynastyState["seasons"][number]) => void;
