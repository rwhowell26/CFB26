"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { BracketologyTab } from "@/components/BracketologyTab";
import { BracketTab } from "@/components/BracketTab";
import { CbbConferencesTab } from "@/components/CbbConferencesTab";
import { CbbTeamClickProvider, CbbTeamResume } from "@/components/CbbTeamResume";
import { ContentionTab } from "@/components/ContentionTab";
import { EliminatorTab } from "@/components/EliminatorTab";
import { CBB_SEASON_LABEL, CBB_SEASON_YEAR, FIELD_SIZE, PLAY_IN_GAMES, PLAY_IN_TEAMS } from "@/lib/cbb-season";
import { dropUnreleasedRanks, emptyMetrics } from "@/lib/cbb-metrics";
import {
  hydrateCbbStoreFromLocalStorage,
  latestSnapshot,
  useCbbStore,
} from "@/lib/cbb-storage";
import type { CbbDraft, CbbQuad, CbbSnapshot, CbbTeam, CbbTeamMetrics } from "@/lib/cbb-types";

type Payload = {
  season: number;
  seasonLabel: string;
  teams: CbbTeam[];
  metrics: Record<string, CbbTeamMetrics>;
  conferences: string[];
  error?: string;
};

export function BasketballApp() {
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [store, setStore] = useCbbStore();
  const [tab, setTab] = useState<
    "bracketology" | "contention" | "bracket" | "eliminator" | "conferences"
  >("bracketology");
  const [resumeTeamId, setResumeTeamId] = useState<string | null>(null);
  const [resumeQuad, setResumeQuad] = useState<CbbQuad | null>(null);

  useEffect(() => {
    hydrateCbbStoreFromLocalStorage();
  }, []);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 45000);

    (async () => {
      try {
        const res = await fetch("/api/cbb", { cache: "no-store", signal: controller.signal });
        const json = (await res.json()) as Payload;
        if (!res.ok) throw new Error(json.error || "Failed to load basketball data");
        if (cancelled) return;
        setData(json);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error && err.name === "AbortError"
              ? "Timed out loading D1 basketball. Refresh to try again."
              : err instanceof Error
                ? err.message
                : "Failed to load data",
          );
        }
      } finally {
        window.clearTimeout(timeout);
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, []);

  const teams = data?.teams ?? [];
  const conferences = data?.conferences ?? [];
  const metrics = useMemo(() => {
    const map = new Map<string, CbbTeamMetrics>();
    for (const team of teams) {
      map.set(team.id, dropUnreleasedRanks(data?.metrics[team.id] ?? emptyMetrics(team.id)));
    }
    return map;
  }, [data, teams]);
  const teamsById = useMemo(
    () => new Map((data?.teams ?? []).map((team) => [team.id, team])),
    [data],
  );
  const openTeam = useCallback((teamId: string, quad?: CbbQuad) => {
    setResumeTeamId(teamId);
    setResumeQuad(quad ?? null);
  }, []);
  const closeResume = useCallback(() => {
    setResumeTeamId(null);
    setResumeQuad(null);
  }, []);

  const patchStore = (next: {
    snapshots?: CbbSnapshot[];
    draft?: CbbDraft | null;
    viewingId?: string | null;
    eliminatorLockedIds?: string[];
    eliminatorEliminatedIds?: string[];
    contentionApprovedIds?: string[] | null;
    bracketPlacements?: Record<string, Record<string, string>>;
  }) => {
    setStore({
      ...store,
      snapshots: next.snapshots ?? store.snapshots,
      draft: next.draft === undefined ? store.draft : next.draft,
      viewingId: next.viewingId === undefined ? store.viewingId : next.viewingId,
      eliminatorLockedIds: next.eliminatorLockedIds ?? store.eliminatorLockedIds,
      eliminatorEliminatedIds: next.eliminatorEliminatedIds ?? store.eliminatorEliminatedIds,
      contentionApprovedIds:
        next.contentionApprovedIds === undefined
          ? store.contentionApprovedIds
          : next.contentionApprovedIds,
      bracketPlacements: next.bracketPlacements ?? store.bracketPlacements,
    });
  };

  if (loading) {
    return <div className="boot">Loading {CBB_SEASON_LABEL} men&apos;s basketball…</div>;
  }

  if (error || !data) {
    return (
      <div className="boot error">
        <p>Could not load basketball data.</p>
        <p>{error}</p>
        <button type="button" className="primary-btn" onClick={() => window.location.reload()}>
          Retry
        </button>
      </div>
    );
  }

  const latest = latestSnapshot(store);
  const resumeTeam = resumeTeamId ? teamsById.get(resumeTeamId) ?? null : null;

  return (
    <CbbTeamClickProvider onOpenTeam={openTeam}>
      <div
        className={`app-shell cbb-mode${store.draft && tab === "bracketology" ? " is-scrub" : ""}${
          tab === "bracket" ? " is-bracket" : ""
        }`}
      >
      <header className="topbar">
        <div className="brand-block">
          <p className="brand">CBB{String(CBB_SEASON_YEAR).slice(2)}</p>
          <h1>
            {tab === "eliminator"
              ? "Eliminator"
              : tab === "conferences"
                ? "Conferences"
                : tab === "bracket"
                  ? "Bracket"
                  : tab === "contention"
                    ? "In Contention"
                    : "Bracketology"}
          </h1>
          <p className="tagline">
            {CBB_SEASON_LABEL} · {teams.length} D1 teams · {conferences.length} auto-bids ·{" "}
            {Math.max(0, FIELD_SIZE - conferences.length)} at-large · {PLAY_IN_TEAMS} play-in · {PLAY_IN_GAMES}{" "}
            Opening Round games
            {latest ? ` · last saved ${latest.label}` : ""}
          </p>
        </div>
      </header>

      <nav className="tabs" aria-label="Basketball">
        <button
          type="button"
          className={tab === "bracketology" ? "active" : ""}
          onClick={() => setTab("bracketology")}
        >
          Bracketology
        </button>
        <button
          type="button"
          className={tab === "contention" ? "active" : ""}
          onClick={() => setTab("contention")}
        >
          In Contention
        </button>
        <button
          type="button"
          className={tab === "bracket" ? "active" : ""}
          onClick={() => setTab("bracket")}
        >
          Bracket
        </button>
        <button
          type="button"
          className={tab === "eliminator" ? "active" : ""}
          onClick={() => setTab("eliminator")}
        >
          Eliminator
        </button>
        <button
          type="button"
          className={tab === "conferences" ? "active" : ""}
          onClick={() => setTab("conferences")}
        >
          Conferences
        </button>
      </nav>

      {tab === "conferences" ? (
        <CbbConferencesTab teams={teams} metrics={metrics} />
      ) : tab === "contention" ? (
        <ContentionTab
          teams={teams}
          metrics={metrics}
          snapshot={latest}
          conferences={conferences}
          approvedIds={store.contentionApprovedIds}
          eliminatedIds={store.eliminatorEliminatedIds ?? []}
          onApprovedIds={(ids) => patchStore({ contentionApprovedIds: ids })}
        />
      ) : tab === "bracket" ? (
        <BracketTab
          teams={teams}
          metrics={metrics}
          conferences={conferences}
          snapshots={store.snapshots}
          viewingId={store.viewingId}
          onViewingId={(id) => patchStore({ viewingId: id })}
          placements={store.bracketPlacements ?? {}}
          onPlacements={(bracketPlacements) => patchStore({ bracketPlacements })}
        />
      ) : tab === "eliminator" ? (
        <EliminatorTab
          teams={teams}
          metrics={metrics}
          lockedIds={store.eliminatorLockedIds ?? []}
          eliminatedIds={store.eliminatorEliminatedIds ?? []}
          onChange={(next) =>
            patchStore({
              eliminatorLockedIds: next.lockedIds,
              eliminatorEliminatedIds: next.eliminatedIds,
            })
          }
        />
      ) : (
        <BracketologyTab
          teams={teams}
          metrics={metrics}
          conferences={conferences}
          snapshots={store.snapshots}
          draft={store.draft}
          viewingId={store.viewingId}
          eliminatedIds={store.eliminatorEliminatedIds ?? []}
          onStoreChange={patchStore}
        />
      )}
        {resumeTeam ? (
          <CbbTeamResume
            key={resumeTeam.id}
            team={resumeTeam}
            metrics={metrics.get(resumeTeam.id) ?? emptyMetrics(resumeTeam.id)}
            teamsById={teamsById}
            metricsById={metrics}
            selectedQuad={resumeQuad}
            onSelectQuad={setResumeQuad}
            onClose={closeResume}
          />
        ) : null}
      </div>
    </CbbTeamClickProvider>
  );
}
