"use client";

import { useState } from "react";
import { WorldCupFlag } from "@/components/WorldCupFlag";
import { WorldCupTeamPicker, type TeamPickerTarget } from "@/components/WorldCupTeamPicker";
import { nationById } from "@/lib/world-cup-nations";
import {
  groupStandings,
  groupTeamIds,
  knockoutResult,
  knockoutSides,
  playoffResult,
  qualifyingFor,
  scoreOf,
  type KnockoutTie,
  type QualFederationId,
  type QualGroup,
  type QualifyingState,
  type Score,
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
          {table.map((row, index) => (
            <tr key={row.slot} className={index < group.advance ? "is-advance" : ""}>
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
          ))}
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

function PlayoffCard({
  federation,
  state,
  setScore,
}: {
  federation: QualFederationId;
  state: QualifyingState;
  setScore: (id: string, score: Score) => void;
}) {
  const result = playoffResult(federation, state);
  const prefix = federation === "afc" ? "afc-r5" : "concacaf-po";
  const home = nationById(result.homeId);
  const away = nationById(result.awayId);
  return (
    <div className="wc-playoff-card">
      <div className="wc-tie-side">
        {home ? <WorldCupFlag nation={home} className="wc-flag-sm" /> : null}
        <span>{home?.name ?? (federation === "afc" ? "R4 A runner-up" : "Best 3rd")}</span>
      </div>
      <div className="wc-tie-side">
        {away ? <WorldCupFlag nation={away} className="wc-flag-sm" /> : null}
        <span>{away?.name ?? (federation === "afc" ? "R4 B runner-up" : "Next best 3rd")}</span>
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
