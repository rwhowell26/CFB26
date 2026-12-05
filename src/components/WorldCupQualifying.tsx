"use client";

import { useState } from "react";
import { WorldCupFlag } from "@/components/WorldCupFlag";
import { WorldCupTeamPicker, type TeamPickerTarget } from "@/components/WorldCupTeamPicker";
import { nationById } from "@/lib/world-cup-nations";
import {
  cafPlayoffBracket,
  groupStandings,
  groupTeamIds,
  knockoutResult,
  knockoutSides,
  playoffPrefix,
  playoffResult,
  qualifyingFor,
  scoreOf,
  type KnockoutTie,
  type QualFederationId,
  type QualGroup,
  type QualifyingState,
  type Score,
  type TieState,
} from "@/lib/world-cup-qualifying";
import { useWorldCupQualifying } from "@/lib/world-cup-storage";

function ScoreBox({
  value,
  onChange,
  ariaLabel,
}: {
  value: number | null;
  onChange: (next: number | null) => void;
  ariaLabel: string;
}) {
  return (
    <input
      className="wc-score"
      inputMode="numeric"
      aria-label={ariaLabel}
      value={value ?? ""}
      onChange={(event) => {
        const raw = event.target.value.trim();
        if (raw === "") {
          onChange(null);
          return;
        }
        if (/^\d{1,2}$/.test(raw)) onChange(Number(raw));
      }}
    />
  );
}

function ScorePair({
  id,
  state,
  setScore,
  homeLabel,
  awayLabel,
}: {
  id: string;
  state: QualifyingState;
  setScore: (id: string, score: Score) => void;
  homeLabel: string;
  awayLabel: string;
}) {
  const score = scoreOf(state, id);
  return (
    <span className="wc-score-pair">
      <ScoreBox
        value={score.home}
        ariaLabel={`${homeLabel} score`}
        onChange={(home) => setScore(id, { ...score, home })}
      />
      <span className="wc-score-dash">–</span>
      <ScoreBox
        value={score.away}
        ariaLabel={`${awayLabel} score`}
        onChange={(away) => setScore(id, { ...score, away })}
      />
    </span>
  );
}

function NationSpot({
  nationId,
  label,
  onClick,
}: {
  nationId: string | null;
  label: string;
  onClick: () => void;
}) {
  const nation = nationById(nationId);
  return (
    <button type="button" className="wc-nation-spot" aria-label={label} onClick={onClick}>
      {nation ? (
        <>
          <WorldCupFlag nation={nation} className="wc-flag-sm" />
          <span>{nation.name}</span>
        </>
      ) : (
        <span className="wc-nation-empty">Add team</span>
      )}
    </button>
  );
}

function teamLabel(id: string | null, fallback: string) {
  return nationById(id)?.name ?? fallback;
}

function KnockoutRound({
  federation,
  ties,
  state,
  setScore,
  onPickSide,
}: {
  federation: QualFederationId;
  ties: KnockoutTie[];
  state: QualifyingState;
  setScore: (id: string, score: Score) => void;
  onPickSide: (tie: KnockoutTie, side: "home" | "away") => void;
}) {
  return (
    <ol className="wc-ties">
      {ties.map((tie) => {
        const result = knockoutResult(tie, state);
        const sides = knockoutSides(tie, state);
        return (
          <li key={tie.id} className={`wc-tie${result.winnerId ? " is-decided" : ""}`}>
            <div className="wc-tie-side">
              <span className="wc-seed">{tie.homeSeed}</span>
              <NationSpot
                nationId={sides.homeId}
                label={`Add ${federation.toUpperCase()} team, seed ${tie.homeSeed}`}
                onClick={() => onPickSide(tie, "home")}
              />
            </div>
            <div className="wc-tie-side">
              <span className="wc-seed">{tie.awaySeed}</span>
              <NationSpot
                nationId={sides.awayId}
                label={`Add ${federation.toUpperCase()} team, seed ${tie.awaySeed}`}
                onClick={() => onPickSide(tie, "away")}
              />
            </div>
            <div className="wc-tie-scores">
              <span>G1</span>
              <ScorePair
                id={`${tie.id}-g1`}
                state={state}
                setScore={setScore}
                homeLabel={teamLabel(sides.homeId, `Seed ${tie.homeSeed}`)}
                awayLabel={teamLabel(sides.awayId, `Seed ${tie.awaySeed}`)}
              />
              <span>G2</span>
              <ScorePair
                id={`${tie.id}-g2`}
                state={state}
                setScore={setScore}
                homeLabel={teamLabel(sides.awayId, `Seed ${tie.awaySeed}`)}
                awayLabel={teamLabel(sides.homeId, `Seed ${tie.homeSeed}`)}
              />
              <span className="wc-agg">
                Agg{" "}
                {result.aggHome === null
                  ? "–"
                  : `${result.aggHome}–${result.aggAway}`}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function GroupCard({
  federation,
  group,
  state,
  setScore,
  onPickSlot,
}: {
  federation: QualFederationId;
  group: QualGroup;
  state: QualifyingState;
  setScore: (id: string, score: Score) => void;
  onPickSlot: (group: QualGroup, slot: number) => void;
}) {
  const teams = groupTeamIds(state, group);
  const table = groupStandings(group, state);
  return (
    <article className="wc-group" data-size={group.size}>
      <h3>Group {group.letter}</h3>
      <table className="wc-table">
        <thead>
          <tr>
            <th></th>
            <th>Team</th>
            <th>W</th>
            <th>D</th>
            <th>L</th>
            <th>GD</th>
            <th>Pts</th>
          </tr>
        </thead>
        <tbody>
          {table.map((row, index) => {
            const playoffFrom = group.playoffPlaces ?? 0;
            const rowClass =
              index < group.advance
                ? "is-advance"
                : index < group.advance + playoffFrom
                  ? "is-playoff-path"
                  : "";
            return (
              <tr key={row.slot} className={rowClass}>
                <td>{index + 1}</td>
                <td>
                  <NationSpot
                    nationId={teams[row.slot - 1] ?? null}
                    label={`Add ${federation.toUpperCase()} team, Group ${group.letter} slot ${row.slot}`}
                    onClick={() => onPickSlot(group, row.slot)}
                  />
                </td>
                <td>{row.won}</td>
                <td>{row.drawn}</td>
                <td>{row.lost}</td>
                <td>{row.gd}</td>
                <td>{row.points}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <ol className="wc-fixtures">
        {group.fixtures.map((fixture, index) => {
          const homeId = teams[fixture.homeSlot - 1] ?? null;
          const awayId = teams[fixture.awaySlot - 1] ?? null;
          return (
            <li key={fixture.id}>
              <span className="wc-md">{index + 1}</span>
              <span className="wc-fx-team">{teamLabel(homeId, "TBD")}</span>
              <ScorePair
                id={fixture.id}
                state={state}
                setScore={setScore}
                homeLabel={teamLabel(homeId, `Team ${fixture.homeSlot}`)}
                awayLabel={teamLabel(awayId, `Team ${fixture.awaySlot}`)}
              />
              <span className="wc-fx-team is-away">{teamLabel(awayId, "TBD")}</span>
            </li>
          );
        })}
      </ol>
    </article>
  );
}

function playoffPlaceholders(federation: QualFederationId): { home: string; away: string } {
  if (federation === "afc") return { home: "R4 A runner-up", away: "R4 B runner-up" };
  if (federation === "caf") return { home: "SF1 winner", away: "SF2 winner" };
  return { home: "Best 3rd", away: "Next best 3rd" };
}

function TwoLegPlayoff({
  prefix,
  result,
  homeFallback,
  awayFallback,
  state,
  setScore,
}: {
  prefix: string;
  result: TieState;
  homeFallback: string;
  awayFallback: string;
  state: QualifyingState;
  setScore: (id: string, score: Score) => void;
}) {
  const home = nationById(result.homeId);
  const away = nationById(result.awayId);
  return (
    <div className={`wc-playoff-card${result.winnerId ? " is-decided" : ""}`}>
      <div className="wc-tie-side">
        {home ? <WorldCupFlag nation={home} className="wc-flag-sm" /> : null}
        <span>{home?.name ?? homeFallback}</span>
      </div>
      <div className="wc-tie-side">
        {away ? <WorldCupFlag nation={away} className="wc-flag-sm" /> : null}
        <span>{away?.name ?? awayFallback}</span>
      </div>
      <div className="wc-tie-scores">
        <span>G1</span>
        <ScorePair
          id={`${prefix}-g1`}
          state={state}
          setScore={setScore}
          homeLabel={home?.name ?? "Home"}
          awayLabel={away?.name ?? "Away"}
        />
        <span>G2</span>
        <ScorePair
          id={`${prefix}-g2`}
          state={state}
          setScore={setScore}
          homeLabel={away?.name ?? "Home"}
          awayLabel={home?.name ?? "Away"}
        />
        <span className="wc-agg">
          Agg {result.aggHome === null ? "–" : `${result.aggHome}–${result.aggAway}`}
        </span>
      </div>
    </div>
  );
}

function PlayoffCard({
  federation,
  state,
  setScore,
}: {
  federation: QualFederationId;
  state: QualifyingState;
  setScore: (id: string, score: Score) => void;
}) {
  if (federation === "caf") {
    const bracket = cafPlayoffBracket(state);
    return (
      <div className="wc-playoff-stack">
        <table className="wc-table wc-ru-table">
          <thead>
            <tr>
              <th></th>
              <th>Runners-up</th>
              <th>Pts</th>
              <th>GD</th>
            </tr>
          </thead>
          <tbody>
            {bracket.runnersUp.length ? (
              bracket.runnersUp.map((row, index) => {
                const nation = nationById(row.nationId);
                return (
                  <tr key={row.nationId} className={index < 4 ? "is-playoff-path" : ""}>
                    <td>{index + 1}</td>
                    <td>{nation?.name ?? "TBD"}</td>
                    <td>{row.points}</td>
                    <td>{row.gd}</td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={4} className="wc-ru-empty">
                  Pick group teams — the four best 2nd-place sides land here.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <h3>Semi-final 1</h3>
        <TwoLegPlayoff
          prefix="caf-po-sf1"
          result={bracket.sf1}
          homeFallback="Best runner-up"
          awayFallback="4th-best runner-up"
          state={state}
          setScore={setScore}
        />
        <h3>Semi-final 2</h3>
        <TwoLegPlayoff
          prefix="caf-po-sf2"
          result={bracket.sf2}
          homeFallback="2nd-best runner-up"
          awayFallback="3rd-best runner-up"
          state={state}
          setScore={setScore}
        />
        <h3>Final</h3>
        <TwoLegPlayoff
          prefix="caf-po-final"
          result={bracket.final}
          homeFallback="SF1 winner"
          awayFallback="SF2 winner"
          state={state}
          setScore={setScore}
        />
      </div>
    );
  }

  const placeholders = playoffPlaceholders(federation);
  return (
    <TwoLegPlayoff
      prefix={playoffPrefix(federation)}
      result={playoffResult(federation, state)}
      homeFallback={placeholders.home}
      awayFallback={placeholders.away}
      state={state}
      setScore={setScore}
    />
  );
}

export function WorldCupQualifying({ federation }: { federation: QualFederationId }) {
  const { state, setGroupTeam, setScore, setTieTeam } = useWorldCupQualifying();
  const [picker, setPicker] = useState<TeamPickerTarget | null>(null);
  const qual = qualifyingFor(federation);

  const openGroupPicker = (group: QualGroup, slot: number) => {
    const teams = groupTeamIds(state, group);
    const currentId = teams[slot - 1] ?? null;
    const usedIds = new Set(teams.filter((id): id is string => Boolean(id)));
    setPicker({
      federation,
      title: `Group ${group.letter} · slot ${slot}`,
      currentId,
      usedIds,
      onPick: (nationId) => {
        setGroupTeam(group.id, slot, nationId);
        setPicker(null);
      },
    });
  };

  const openTiePicker = (tie: KnockoutTie, side: "home" | "away") => {
    const sides = knockoutSides(tie, state);
    const currentId = side === "home" ? sides.homeId : sides.awayId;
    const usedIds = new Set([sides.homeId, sides.awayId].filter((id): id is string => Boolean(id)));
    setPicker({
      federation,
      title: `${side === "home" ? "Home" : "Away"} · seed ${side === "home" ? tie.homeSeed : tie.awaySeed}`,
      currentId,
      usedIds,
      onPick: (nationId) => {
        setTieTeam(tie.id, side, nationId);
        setPicker(null);
      },
    });
  };

  return (
    <div className="wc-qual" data-fed={federation}>
      {qual.rounds.map((round) => (
        <section key={round.id} className={`wc-round is-${round.kind}`}>
          <header className="wc-round-head">
            <h2>{round.name}</h2>
            <p>{round.blurb}</p>
          </header>
          {round.kind === "knockout" ? (
            <KnockoutRound
              federation={federation}
              ties={round.ties}
              state={state}
              setScore={setScore}
              onPickSide={openTiePicker}
            />
          ) : null}
          {round.kind === "groups" ? (
            <div className="wc-groups">
              {round.groups.map((group) => (
                <GroupCard
                  key={group.id}
                  federation={federation}
                  group={group}
                  state={state}
                  setScore={setScore}
                  onPickSlot={openGroupPicker}
                />
              ))}
            </div>
          ) : null}
          {round.kind === "playoff" ? (
            <PlayoffCard federation={federation} state={state} setScore={setScore} />
          ) : null}
        </section>
      ))}
      {picker ? <WorldCupTeamPicker target={picker} onClose={() => setPicker(null)} /> : null}
    </div>
  );
}
