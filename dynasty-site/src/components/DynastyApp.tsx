"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import {
  HOUR_ACTIONS,
  POSITIONS,
  STAGE_LABEL,
  STEPS,
  VISIT_CAP,
  addGoal,
  addKeeper,
  addRecruit,
  advanceWeek,
  boardOrder,
  canPitch,
  changeOffer,
  exportDynastyJson,
  goToStep,
  hoursUsed,
  importDynastyJson,
  nilRead,
  offersOut,
  parseOptionalInt,
  phaseNote,
  pointsLeft,
  removeGoal,
  removeKeeper,
  removeRecruit,
  resetFloor,
  seasonRecord,
  setGame,
  signedCount,
  startNextSeason,
  updateGoal,
  updateKeeper,
  updateRecruit,
  visitsScheduled,
  weekBrief,
  type CoachRole,
  type GameResult,
  type Stage,
  type GameSite,
  type HourAction,
  type Recruit,
  type Risk,
} from "@/lib/dynasty";
import { useDynastyStore } from "@/lib/dynasty-storage";
import { teamVars } from "@/lib/book";
import { teamById } from "@/lib/teams";
import { SeasonBook } from "@/components/SeasonBook";

const RISKS: Risk[] = ["high", "med", "low"];
const RISK_LABEL: Record<Risk, string> = { high: "High", med: "Medium", low: "Low" };

export function DynastyApp() {
  const [state, update] = useDynastyStore();
  const step = STEPS[state.step] ?? STEPS[0];
  const brief = useMemo(() => weekBrief(state), [state]);
  const board = useMemo(() => boardOrder(state), [state]);
  const record = seasonRecord(state);
  const left = pointsLeft(state);
  const used = hoursUsed(state);
  const visits = visitsScheduled(state);
  const signed = signedCount(state);
  const game = state.games[step.id];
  const [logging, setLogging] = useState<string | null>(null);
  const [armSeason, setArmSeason] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [draftPosition, setDraftPosition] = useState<string>("ATH");
  const [draftStars, setDraftStars] = useState(4);
  const [keeperName, setKeeperName] = useState("");
  const [goalText, setGoalText] = useState("");
  const nameRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [desk, setDesk] = useState<"book" | "week">("book");
  const activeBook = state.seasons[state.bookIndex] ?? state.seasons[0];
  const showGame = step.plays && (logging === step.id || Boolean(game?.opponent || game?.result || game?.score));
  const atEnd = state.step >= STEPS.length - 1;

  const jump = (index: number) => {
    setArmSeason(false);
    setNotice(null);
    update((current) => goToStep(current, index));
  };

  const backup = () => {
    const blob = new Blob([exportDynastyJson(state)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${fileSlug(state.school)}-cfb27.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="app-shell dynasty" style={teamVars(teamById(activeBook.teamId))}>
      <header className="dynasty-head">
        <div>
          <p className="eyebrow">EA CFB 27</p>
          <h1 className="brand">Dynasty</h1>
          <p className="tagline">
            A blank season book for each school you take. Saved in this browser. Take a backup if you switch devices.
          </p>
        </div>
        <div className="top-actions">
          <button type="button" className="ghost-btn" onClick={backup}>
            Backup
          </button>
          <button type="button" className="ghost-btn" onClick={() => fileRef.current?.click()}>
            Restore
          </button>
          <input
            ref={fileRef}
            className="dynasty-file"
            type="file"
            accept="application/json,.json"
            aria-label="Restore a dynasty backup"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              try {
                const next = importDynastyJson(await file.text());
                update(() => next);
                setNotice(`Restored ${next.school || "the backup"}.`);
              } catch (error) {
                setNotice(error instanceof Error ? error.message : "Could not restore that file.");
              }
            }}
          />
        </div>
      </header>

      <div className="book-sheets" role="tablist" aria-label="Desk">
        <button type="button" role="tab" aria-selected={desk === "book"} className={desk === "book" ? "dynasty-chip on" : "dynasty-chip"} onClick={() => setDesk("book")}>
          Season book
        </button>
        <button type="button" role="tab" aria-selected={desk === "week"} className={desk === "week" ? "dynasty-chip on" : "dynasty-chip"} onClick={() => setDesk("week")}>
          This week
        </button>
      </div>

      {desk === "book" ? <SeasonBook state={state} update={update} /> : null}
      {desk === "week" ? (
      <>
      <section className="panel dynasty-identity" aria-label="Program">
        <Field label="School">
          <input
            value={state.school}
            placeholder="School"
            onChange={(event) => update((current) => ({ ...current, school: event.target.value }))}
          />
        </Field>
        <Field label="Coach">
          <input
            value={state.coach}
            placeholder="Coach"
            onChange={(event) => update((current) => ({ ...current, coach: event.target.value }))}
          />
        </Field>
        <Field label="Role">
          <select
            value={state.role}
            onChange={(event) => update((current) => ({ ...current, role: event.target.value as CoachRole }))}
          >
            <option value="HC">Head coach</option>
            <option value="OC">Offensive coordinator</option>
            <option value="DC">Defensive coordinator</option>
          </select>
        </Field>
        <Field label="Conference">
          <input
            value={state.conference}
            placeholder="Conference"
            onChange={(event) => update((current) => ({ ...current, conference: event.target.value }))}
          />
        </Field>
        <Field label="Year">
          <input
            type="number"
            min={1}
            max={30}
            inputMode="numeric"
            value={state.season}
            onChange={(event) => {
              const season = parseOptionalInt(event.target.value);
              if (season === null) return;
              update((current) => ({ ...current, season: Math.min(30, Math.max(1, season)) }));
            }}
          />
        </Field>
      </section>

      <section className="panel dynasty-week" aria-label="Week">
        <button type="button" className="ghost-btn" disabled={state.step === 0} onClick={() => jump(state.step - 1)}>
          Back
        </button>
        <div className="dynasty-week-copy">
          <p className="dynasty-kicker">
            {step.label}
            <span>
              {record.wins}–{record.losses}
            </span>
          </p>
          <label className="dynasty-jump">
            <span className="sr-only">Jump to a week</span>
            <select
              value={state.step}
              onChange={(event) => {
                const index = Number(event.target.value);
                const forward = index > state.step;
                const planned = state.recruits.some((recruit) => recruit.visit || recruit.action !== "none");
                jump(index);
                if (forward && planned) setNotice("Hours and visits cleared for the new week.");
              }}
            >
              {STEPS.map((item, index) => (
                <option key={item.id} value={index}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <p className="dynasty-phase">{phaseNote(state)}</p>
        </div>
        {atEnd ? (
          armSeason ? (
            <div className="dynasty-confirm">
              <p>Signed and lost players leave the board. Points reset.</p>
              <button
                type="button"
                className="primary-btn"
                onClick={() => {
                  update(startNextSeason);
                  setArmSeason(false);
                  setNotice(`Year ${state.season + 1}. Enter the new budget.`);
                }}
              >
                Start year {Math.min(30, state.season + 1)}
              </button>
              <button type="button" className="ghost-btn" onClick={() => setArmSeason(false)}>
                Stay
              </button>
            </div>
          ) : (
            <button type="button" className="primary-btn" onClick={() => setArmSeason(true)}>
              Next season
            </button>
          )
        ) : (
          <button
            type="button"
            className="primary-btn"
            onClick={() => {
              const planned = state.recruits.some((recruit) => recruit.visit || recruit.action !== "none");
              update((current) => advanceWeek(current));
              setNotice(planned ? "Hours and visits cleared." : null);
              setArmSeason(false);
            }}
          >
            Next week
          </button>
        )}
      </section>

      {notice ? <p className="toast">{notice}</p> : null}

      <ul className="dynasty-brief" aria-live="polite" aria-label="This week">
        {brief.map((item) => (
          <li key={item.id} className={item.tone}>
            {item.text}
          </li>
        ))}
      </ul>

      <section className="panel dynasty-ledger" aria-label="Budget">
        <NumberField
          label="Dynasty Points"
          value={state.points}
          placeholder={state.lastPoints ? `Last year ${state.lastPoints}` : "Budget"}
          onChange={(points) => update((current) => ({ ...current, points }))}
        />
        <NumberField label="Staff" value={state.staff} onChange={(staff) => update((current) => ({ ...current, staff }))} />
        <NumberField
          label="Facilities"
          value={state.facilities}
          onChange={(facilities) => update((current) => ({ ...current, facilities }))}
        />
        <NumberField
          label="Roster NIL"
          value={state.rosterNil}
          onChange={(rosterNil) => update((current) => ({ ...current, rosterNil }))}
        />
        <NumberField
          label="Hour pool"
          value={state.weeklyHours}
          placeholder="Optional"
          onChange={(weeklyHours) => update((current) => ({ ...current, weeklyHours }))}
        />
        <NumberField
          label="Open spots"
          value={state.openSpots}
          placeholder="35"
          onChange={(openSpots) => update((current) => ({ ...current, openSpots }))}
        />
        <Readout label="Left" value={left === null ? "—" : formatPoints(left)} warn={left !== null && left < 0} />
        <Readout label="Offers out" value={formatPoints(offersOut(state))} />
        <Readout label="Hours" value={state.weeklyHours === null ? String(used) : `${used}/${state.weeklyHours}`} warn={state.weeklyHours !== null && used > state.weeklyHours} />
        <Readout label="Visits" value={`${visits}/${VISIT_CAP}`} warn={visits > VISIT_CAP} />
        <Readout label="Signed" value={String(signed)} />
      </section>

      {step.plays && !showGame ? (
        <button type="button" className="ghost-btn dynasty-log" onClick={() => setLogging(step.id)}>
          Log a game
        </button>
      ) : null}
      {step.plays && showGame ? (
        <GameRow
          opponent={game?.opponent ?? ""}
          site={game?.site ?? "home"}
          result={game?.result ?? null}
          score={game?.score ?? ""}
          onChange={(patch) => update((current) => setGame(current, patch))}
        />
      ) : null}

      <section className="panel" aria-label="Recruiting board">
        <div className="panel-header">
          <h2>Board</h2>
          <p>Set the stage from Open through Signed. Lost refunds the offer. Up to 2× expected NIL, and a higher offer becomes the new floor.</p>
        </div>
        <form
          className="dynasty-add"
          onSubmit={(event) => {
            event.preventDefault();
            const name = draftName.trim();
            if (name === "") return;
            update((current) =>
              addRecruit(current, {
                name,
                position: draftPosition,
                stars: draftStars,
                portal: step.id === "portal",
              }),
            );
            setDraftName("");
            nameRef.current?.focus();
          }}
        >
          <Field label="Name">
            <input
              ref={nameRef}
              value={draftName}
              placeholder="Prospect"
              onChange={(event) => setDraftName(event.target.value)}
            />
          </Field>
          <Field label="Pos">
            <select value={draftPosition} onChange={(event) => setDraftPosition(event.target.value)}>
              {POSITIONS.map((position) => (
                <option key={position}>{position}</option>
              ))}
            </select>
          </Field>
          <Field label="Stars">
            <select value={draftStars} onChange={(event) => setDraftStars(Number(event.target.value))}>
              {[5, 4, 3, 2, 1].map((stars) => (
                <option key={stars} value={stars}>
                  {stars}★
                </option>
              ))}
            </select>
          </Field>
          <button type="submit" className="primary-btn">
            Add
          </button>
        </form>

        {board.length === 0 ? <p className="dynasty-empty">Nobody here yet. A name is enough to start.</p> : null}
        <ul className="dynasty-board">
          {board.map((recruit) => (
            <RecruitRow
              key={recruit.id}
              recruit={recruit}
              showPortal={step.id === "portal" || step.id === "offseason" || recruit.portal}
              onChange={(recipe) => update((current) => updateRecruit(current, recruit.id, recipe))}
              onRemove={() => update((current) => removeRecruit(current, recruit.id))}
            />
          ))}
        </ul>
      </section>

      <details className="panel dynasty-fold">
        <summary>Might leave ({state.keepers.length})</summary>
        <form
          className="dynasty-add"
          onSubmit={(event) => {
            event.preventDefault();
            update((current) => addKeeper(current, { name: keeperName }));
            setKeeperName("");
          }}
        >
          <Field label="Player">
            <input
              value={keeperName}
              placeholder="Someone the portal might take"
              onChange={(event) => setKeeperName(event.target.value)}
            />
          </Field>
          <button type="submit" className="primary-btn">
            Add
          </button>
        </form>
        <ul className="dynasty-keepers">
          {state.keepers.map((keeper) => (
            <li key={keeper.id}>
              <input
                aria-label={`Name for ${keeper.name || "player"}`}
                value={keeper.name}
                onChange={(event) =>
                  update((current) => updateKeeper(current, keeper.id, (item) => ({ ...item, name: event.target.value })))
                }
              />
              <select
                aria-label={`Position for ${keeper.name || "player"}`}
                value={POSITIONS.includes(keeper.position as (typeof POSITIONS)[number]) ? keeper.position : "ATH"}
                onChange={(event) =>
                  update((current) => updateKeeper(current, keeper.id, (item) => ({ ...item, position: event.target.value })))
                }
              >
                {POSITIONS.map((position) => (
                  <option key={position}>{position}</option>
                ))}
              </select>
              <select
                aria-label={`Risk for ${keeper.name || "player"}`}
                value={keeper.risk}
                onChange={(event) =>
                  update((current) =>
                    updateKeeper(current, keeper.id, (item) => ({ ...item, risk: event.target.value as Risk })),
                  )
                }
              >
                {RISKS.map((risk) => (
                  <option key={risk} value={risk}>
                    {RISK_LABEL[risk]}
                  </option>
                ))}
              </select>
              <button type="button" className="ghost-btn" onClick={() => update((current) => removeKeeper(current, keeper.id))}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      </details>

      <details className="panel dynasty-fold">
        <summary>Athletic director ({state.goals.filter((goal) => !goal.done).length} open)</summary>
        <form
          className="dynasty-add"
          onSubmit={(event) => {
            event.preventDefault();
            update((current) => addGoal(current, goalText));
            setGoalText("");
          }}
        >
          <Field label="Goal">
            <input
              value={goalText}
              placeholder="Win the rivalry, sign three from Texas…"
              onChange={(event) => setGoalText(event.target.value)}
            />
          </Field>
          <button type="submit" className="primary-btn">
            Add
          </button>
        </form>
        <ul className="dynasty-goals">
          {state.goals.map((goal) => (
            <li key={goal.id}>
              <label>
                <input
                  type="checkbox"
                  checked={goal.done}
                  onChange={(event) =>
                    update((current) => updateGoal(current, goal.id, (item) => ({ ...item, done: event.target.checked })))
                  }
                />
                <input
                  aria-label="Goal"
                  value={goal.text}
                  className={goal.done ? "is-done" : ""}
                  onChange={(event) =>
                    update((current) => updateGoal(current, goal.id, (item) => ({ ...item, text: event.target.value })))
                  }
                />
              </label>
              <button type="button" className="ghost-btn" onClick={() => update((current) => removeGoal(current, goal.id))}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      </details>

      <label className="panel dynasty-notes">
        <span>Notes</span>
        <textarea
          rows={3}
          value={state.notes}
          placeholder="Pipelines, promises, the thing you will forget by Saturday."
          onChange={(event) => update((current) => ({ ...current, notes: event.target.value }))}
        />
      </label>
      </>
      ) : null}
    </div>
  );
}

function RecruitRow({
  recruit,
  showPortal,
  onChange,
  onRemove,
}: {
  recruit: Recruit;
  showPortal: boolean;
  onChange: (recipe: (recruit: Recruit) => Recruit) => void;
  onRemove: () => void;
}) {
  const read = nilRead(recruit);
  const positions = POSITIONS.includes(recruit.position as (typeof POSITIONS)[number])
    ? POSITIONS
    : [recruit.position, ...POSITIONS];
  return (
    <li className={`dynasty-row is-${recruit.stage}`}>
      <div className="dynasty-row-main">
        <span className="dynasty-stars" aria-label={`${recruit.stars} stars`}>
          {recruit.stars}★
        </span>
        <strong className="dynasty-name">{recruit.name}</strong>
        <select
          aria-label={`Position for ${recruit.name}`}
          value={recruit.position}
          onChange={(event) => onChange((current) => ({ ...current, position: event.target.value }))}
        >
          {positions.map((position) => (
            <option key={position}>{position}</option>
          ))}
        </select>
        <select
          className="dynasty-stage"
          aria-label={`Stage for ${recruit.name}`}
          value={recruit.stage}
          onChange={(event) => {
            const stage = event.target.value as Stage;
            onChange((current) => ({
              ...current,
              stage,
              visit: stage === "lost" || stage === "hard" ? false : current.visit,
              action: stage === "lost" ? "none" : current.action,
            }));
          }}
        >
          {(["open", "top5", "top3", "verbal", "hard", "lost"] as const).map((stage) => (
            <option key={stage} value={stage}>
              {STAGE_LABEL[stage]}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={recruit.visit ? "dynasty-chip on" : "dynasty-chip"}
          aria-pressed={recruit.visit}
          onClick={() => onChange((current) => ({ ...current, visit: !current.visit }))}
        >
          Visit
        </button>
        {showPortal ? (
          <button
            type="button"
            className={recruit.portal ? "dynasty-chip on" : "dynasty-chip"}
            aria-pressed={recruit.portal}
            onClick={() => onChange((current) => ({ ...current, portal: !current.portal }))}
          >
            Portal
          </button>
        ) : null}
        <button type="button" className="ghost-btn dynasty-remove" onClick={onRemove} aria-label={`Remove ${recruit.name}`}>
          Remove
        </button>
      </div>
      <div className="dynasty-meta">
        <Field label="Wants">
          <input
            inputMode="numeric"
            value={recruit.expected ?? ""}
            onChange={(event) => {
              const expected = parseOptionalInt(event.target.value);
              if (event.target.value.trim() !== "" && expected === null) return;
              onChange((current) => ({ ...current, expected }));
            }}
          />
        </Field>
        <Field label="Offer">
          <input
            inputMode="numeric"
            value={recruit.offer ?? ""}
            onChange={(event) => {
              const offer = parseOptionalInt(event.target.value);
              if (event.target.value.trim() !== "" && offer === null) return;
              onChange((current) => changeOffer(current, offer));
            }}
          />
        </Field>
        <Field label="Hours">
          <select
            value={recruit.action}
            onChange={(event) => onChange((current) => ({ ...current, action: event.target.value as HourAction }))}
          >
            {HOUR_ACTIONS.map((action) => (
              <option key={action.id} value={action.id} disabled={action.pitch && !canPitch(recruit.stage)}>
                {action.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Note">
          <input
            value={recruit.note}
            placeholder="Rival, dealbreaker, pipeline"
            onChange={(event) => onChange((current) => ({ ...current, note: event.target.value }))}
          />
        </Field>
      </div>
      {read.kind === "under" || read.kind === "bonus" || read.kind === "below-floor" || read.kind === "over-cap" ? (
        <p className={`dynasty-nil is-${read.kind}`}>
          {read.kind === "under" ? "Under the expected NIL. Interest takes a hit each week." : null}
          {read.kind === "bonus" ? `Above expected. ${read.floor} becomes the floor if you drop it later.` : null}
          {read.kind === "below-floor" ? `Under the floor of ${read.floor} you already set.` : null}
          {read.kind === "over-cap" ? `Above the 2× cap of ${read.max}.` : null}
          {read.kind === "below-floor" ? (
            <button type="button" className="ghost-btn" onClick={() => onChange(resetFloor)}>
              Reset floor
            </button>
          ) : null}
        </p>
      ) : null}
    </li>
  );
}

function GameRow({
  opponent,
  site,
  result,
  score,
  onChange,
}: {
  opponent: string;
  site: GameSite;
  result: GameResult | null;
  score: string;
  onChange: (patch: { opponent?: string; site?: GameSite; result?: GameResult | null; score?: string }) => void;
}) {
  return (
    <section className="panel dynasty-game" aria-label="This week's game">
      <Field label="Opponent">
        <input value={opponent} placeholder="Opponent" onChange={(event) => onChange({ opponent: event.target.value })} />
      </Field>
      <Field label="Site">
        <select value={site} onChange={(event) => onChange({ site: event.target.value as GameSite })}>
          <option value="home">Home</option>
          <option value="away">Away</option>
          <option value="neutral">Neutral</option>
        </select>
      </Field>
      <div className="dynasty-results" role="group" aria-label="Result">
        {(["win", "loss", "bye"] as const).map((value) => (
          <button
            key={value}
            type="button"
            className={result === value ? "dynasty-chip on" : "dynasty-chip"}
            aria-pressed={result === value}
            onClick={() => onChange({ result: result === value ? null : value })}
          >
            {value === "win" ? "Win" : value === "loss" ? "Loss" : "Bye"}
          </button>
        ))}
      </div>
      <Field label="Score">
        <input value={score} placeholder="34–17" onChange={(event) => onChange({ score: event.target.value })} />
      </Field>
    </section>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="dynasty-field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function NumberField({
  label,
  value,
  placeholder,
  onChange,
}: {
  label: string;
  value: number | null;
  placeholder?: string;
  onChange: (value: number | null) => void;
}) {
  return (
    <Field label={label}>
      <input
        inputMode="numeric"
        placeholder={placeholder}
        value={value ?? ""}
        onChange={(event) => {
          const next = parseOptionalInt(event.target.value);
          if (event.target.value.trim() !== "" && next === null) return;
          onChange(next);
        }}
      />
    </Field>
  );
}

function Readout({ label, value, warn = false }: { label: string; value: string; warn?: boolean }) {
  return (
    <p className={warn ? "dynasty-readout is-warn" : "dynasty-readout"}>
      <span>{label}</span>
      <strong>{value}</strong>
    </p>
  );
}

function fileSlug(school: string): string {
  const slug = school
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug || "dynasty";
}

function formatPoints(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}
