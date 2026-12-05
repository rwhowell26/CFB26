"use client";

import { useState } from "react";
import { WorldCupFlag } from "@/components/WorldCupFlag";
import { WorldCupQualifying } from "@/components/WorldCupQualifying";
import { WorldCupTeamPicker, type TeamPickerTarget } from "@/components/WorldCupTeamPicker";
import { nationById } from "@/lib/world-cup-nations";
import {
  FIFA_FEDERATIONS,
  WORLD_CUP_HOSTS,
  WORLD_CUP_YEAR,
  allocationTotals,
  federationById,
  isFederationId,
  openDirectSlots,
  qualifyingSlots,
  type FederationAllocation,
  type FederationId,
  type QualifyingSlot,
  type WorldCupHost,
} from "@/lib/world-cup";
import {
  isQualFederationId,
  overviewNationId,
  type QualifyingState,
} from "@/lib/world-cup-qualifying";
import { useWorldCupQualifying } from "@/lib/world-cup-storage";

type WcPage = "overview" | FederationId;

const totals = allocationTotals();

function slotClass(kind: QualifyingSlot["kind"], filled: boolean) {
  return `wc-slot is-${kind}${filled ? " is-filled" : ""}`;
}

function SlotFace({
  slot,
  nationId,
}: {
  slot: QualifyingSlot;
  nationId: string | null;
}) {
  const nation = nationById(nationId);
  if (nation) {
    return (
      <>
        <WorldCupFlag nation={nation} />
        <span className="wc-slot-name">{nation.name}</span>
      </>
    );
  }
  return (
    <>
      <span className="wc-slot-index">{slot.kind === "playoff" ? "½" : slot.index}</span>
      <span className="wc-slot-label">{slot.kind === "open" ? "" : slot.label}</span>
      {slot.sublabel ? <span className="wc-slot-tag">{slot.sublabel}</span> : null}
    </>
  );
}

function HostSlot({ host }: { host: WorldCupHost }) {
  const nation = nationById(host.nationId);
  return (
    <li className="wc-slot is-host is-filled" aria-label={`${host.name}, ${host.kind} host`}>
      {nation ? <WorldCupFlag nation={nation} /> : null}
      <span className="wc-slot-name">{host.name}</span>
      <span className="wc-slot-tag">{host.kind === "centenary" ? "Centenary" : "Host"}</span>
    </li>
  );
}

function usedInFederation(
  state: QualifyingState,
  federation: FederationAllocation,
  exceptSlotId: string,
) {
  const used = new Set<string>();
  for (const slot of qualifyingSlots(federation)) {
    if (slot.id === exceptSlotId) continue;
    const id = overviewNationId(state, slot.id);
    if (id) used.add(id);
  }
  return used;
}

function FederationColumn({
  federation,
  onOpen,
  onPickSlot,
  state,
}: {
  federation: FederationAllocation;
  onOpen: (id: FederationId) => void;
  onPickSlot: (federation: FederationAllocation, slot: QualifyingSlot) => void;
  state: QualifyingState;
}) {
  const slots = qualifyingSlots(federation);
  const openCount = openDirectSlots(federation);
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
        {slots.map((slot) => {
          const nationId = overviewNationId(state, slot.id);
          const nation = nationById(nationId);
          return (
            <li key={slot.id}>
              <button
                type="button"
                className={slotClass(slot.kind, Boolean(nation))}
                aria-label={nation ? `${nation.name}. Change team` : `Add a ${federation.abbr} team`}
                onClick={() => onPickSlot(federation, slot)}
              >
                <SlotFace slot={slot} nationId={nationId} />
              </button>
            </li>
          );
        })}
      </ol>
      <p className="wc-col-open">
        {openCount} to win
        {federation.playoffTeams > 0 ? " · play-off path" : " · no IC play-off"}
      </p>
    </section>
  );
}

function Overview({ onOpen }: { onOpen: (id: FederationId) => void }) {
  const { state, setOverviewSlot } = useWorldCupQualifying();
  const [picker, setPicker] = useState<TeamPickerTarget | null>(null);
  const playoffFederations = FIFA_FEDERATIONS.filter((federation) => federation.playoffTeams > 0);

  const openSlotPicker = (federation: FederationAllocation, slot: QualifyingSlot) => {
    const currentId = overviewNationId(state, slot.id);
    setPicker({
      federation: federation.id,
      title: `${federation.abbr} · ${slot.kind === "playoff" ? "Play-off" : `Spot ${slot.index}`}`,
      currentId,
      usedIds: usedInFederation(state, federation, slot.id),
      onPick: (nationId) => {
        setOverviewSlot(slot.id, nationId);
        setPicker(null);
      },
    });
  };

  return (
    <div className="wc-overview">
      <div className="wc-federations">
        <section className="wc-col wc-hosts" data-fed="hosts">
          <div className="wc-col-head">
            <span className="wc-col-abbr">Hosts</span>
            <span className="wc-col-region">Qualified</span>
            <span className="wc-col-count">{WORLD_CUP_HOSTS.length} automatic</span>
          </div>
          <ol className="wc-slots">
            {WORLD_CUP_HOSTS.map((host) => (
              <HostSlot key={host.nationId} host={host} />
            ))}
          </ol>
        </section>
        {FIFA_FEDERATIONS.map((federation) => (
          <FederationColumn
            key={federation.id}
            federation={federation}
            onOpen={onOpen}
            onPickSlot={openSlotPicker}
            state={state}
          />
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
      {picker ? <WorldCupTeamPicker target={picker} onClose={() => setPicker(null)} /> : null}
    </div>
  );
}

function FederationStub({ federation }: { federation: FederationAllocation }) {
  const openCount = openDirectSlots(federation);
  return (
    <div className="panel wc-stub">
      <p className="wc-stub-kicker">{federation.region}</p>
      <h2>{federation.abbr} qualifying</h2>
      <p>
        {federation.directSlots} direct World Cup spots
        {federation.hosts.length > 0
          ? ` (${federation.hosts.map((host) => host.name).join(", ")} already in as hosts)`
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
  const shellMode = page === "overview" ? " is-overview" : isQualFederationId(page) ? " is-qual" : "";

  return (
    <div className={`app-shell wc-mode${shellMode}`}>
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

      {federation && isQualFederationId(federation.id) ? (
        <WorldCupQualifying federation={federation.id} />
      ) : federation ? (
        <FederationStub federation={federation} />
      ) : (
        <Overview onOpen={setPage} />
      )}
    </div>
  );
}
