"use client";

import { useState } from "react";
import {
  FIFA_FEDERATIONS,
  WORLD_CUP_YEAR,
  allocationTotals,
  federationById,
  isFederationId,
  qualifyingSlots,
  type FederationAllocation,
  type FederationId,
  type QualifyingSlot,
} from "@/lib/world-cup";

type WcPage = "overview" | FederationId;

const totals = allocationTotals();

function slotClass(kind: QualifyingSlot["kind"]) {
  return `wc-slot is-${kind}`;
}

function FederationColumn({
  federation,
  onOpen,
}: {
  federation: FederationAllocation;
  onOpen: (id: FederationId) => void;
}) {
  const slots = qualifyingSlots(federation);
  const openCount = federation.directSlots - federation.hosts.length;
  return (
    <section className="wc-col" data-fed={federation.id}>
      <button type="button" className="wc-col-head" onClick={() => onOpen(federation.id)}>
        <span className="wc-col-abbr">{federation.abbr}</span>
        <span className="wc-col-region">{federation.region}</span>
        <span className="wc-col-count">
          {federation.directSlots} direct
          {federation.playoffTeams > 0 ? ` · ${federation.playoffTeams} play-off` : ""}
        </span>
      </button>
      <ol className="wc-slots">
        {slots.map((slot) => (
          <li key={slot.id} className={slotClass(slot.kind)}>
            <span className="wc-slot-index">{slot.kind === "playoff" ? "½" : slot.index}</span>
            <span className="wc-slot-label">{slot.kind === "open" ? "" : slot.label}</span>
            {slot.sublabel ? <span className="wc-slot-tag">{slot.sublabel}</span> : null}
          </li>
        ))}
      </ol>
      <p className="wc-col-open">
        {openCount} to win
        {federation.playoffTeams > 0 ? " · play-off path" : " · no IC play-off"}
      </p>
    </section>
  );
}

function Overview({ onOpen }: { onOpen: (id: FederationId) => void }) {
  const playoffFederations = FIFA_FEDERATIONS.filter((federation) => federation.playoffTeams > 0);
  return (
    <div className="wc-overview">
      <div className="wc-federations">
        {FIFA_FEDERATIONS.map((federation) => (
          <FederationColumn key={federation.id} federation={federation} onOpen={onOpen} />
        ))}
      </div>
      <section className="wc-playoff-bar" aria-label="Intercontinental play-off">
        <div className="wc-playoff-copy">
          <h2>Intercontinental play-off</h2>
          <p>
            {totals.playoffField} teams compete for {totals.playoffWorldCupSpots} World Cup spots.
            One path from each non-UEFA federation
            {totals.playoffHostExtra > 0
              ? `, plus ${totals.playoffHostExtra} extra from a host federation (unnamed for ${WORLD_CUP_YEAR}; CONCACAF got the extra in 2026 as hosts).`
              : "."}
          </p>
        </div>
        <ul className="wc-playoff-feeders">
          {playoffFederations.map((federation) => (
            <li key={federation.id}>
              <button type="button" onClick={() => onOpen(federation.id)}>
                {federation.abbr}
              </button>
            </li>
          ))}
          {totals.playoffHostExtra > 0 ? <li className="is-extra">Host extra</li> : null}
        </ul>
        <ol className="wc-playoff-spots">
          {Array.from({ length: totals.playoffWorldCupSpots }, (_, index) => (
            <li key={index} className="wc-slot is-playoff">
              <span className="wc-slot-index">P{index + 1}</span>
              <span className="wc-slot-label">Play-off berth</span>
              <span className="wc-slot-tag">Not yet won</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

function FederationStub({ federation }: { federation: FederationAllocation }) {
  const openCount = federation.directSlots - federation.hosts.length;
  return (
    <div className="panel wc-stub">
      <p className="wc-stub-kicker">{federation.region}</p>
      <h2>{federation.abbr} qualifying</h2>
      <p>
        {federation.directSlots} direct World Cup spots
        {federation.hosts.length > 0
          ? ` (${federation.hosts.map((host) => host.name).join(", ")} already in)`
          : ""}
        {openCount > 0 ? ` · ${openCount} still to win through qualifying` : ""}.
        {federation.playoffTeams > 0
          ? ` ${federation.playoffTeams === 1 ? "One" : federation.playoffTeams} intercontinental play-off path.`
          : " No intercontinental play-off path."}
      </p>
      <p className="wc-stub-note">Qualifying process will live here.</p>
    </div>
  );
}

export function WorldCupApp() {
  const [page, setPage] = useState<WcPage>("overview");
  const federation = isFederationId(page) ? federationById(page) : null;

  return (
    <div className={`app-shell wc-mode${page === "overview" ? " is-overview" : ""}`}>
      <header className="topbar">
        <div className="brand-block">
          <p className="brand">WC{String(WORLD_CUP_YEAR).slice(2)}</p>
          <h1>
            {federation ? `${federation.abbr} qualifying` : `${WORLD_CUP_YEAR} World Cup`}
          </h1>
          <p className="tagline">
            FIFA 48-team allocation · {totals.hosts} hosts locked · {totals.openDirect} still to
            win · {totals.playoffWorldCupSpots} via play-off
          </p>
        </div>
      </header>

      <nav className="tabs" aria-label="World Cup federations">
        <button
          type="button"
          className={page === "overview" ? "active" : ""}
          onClick={() => setPage("overview")}
        >
          Overview
        </button>
        {FIFA_FEDERATIONS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={page === item.id ? "active" : ""}
            onClick={() => setPage(item.id)}
          >
            {item.abbr}
          </button>
        ))}
      </nav>

      {federation ? (
        <FederationStub federation={federation} />
      ) : (
        <Overview onOpen={setPage} />
      )}
    </div>
  );
}
