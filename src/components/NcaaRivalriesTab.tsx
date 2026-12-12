"use client";

import { useState } from "react";
import { NcaaBoardView } from "@/components/NcaaNationalTab";
import { useNcaaStoredBoard } from "@/lib/ncaa-board-storage";
import { NCAA_EGGBOWL_BOARD, NCAA_RIVALRIES } from "@/lib/ncaa-championships";

export function NcaaRivalriesTab() {
  const [rivalryId, setRivalryId] = useState(NCAA_RIVALRIES[0]?.id ?? "eggbowl");
  const rivalry = NCAA_RIVALRIES.find((item) => item.id === rivalryId) ?? NCAA_RIVALRIES[0] ?? null;
  const memory = useNcaaStoredBoard(
    rivalry ? `cfb26-ncaa-rivalry-${rivalry.id}-v1` : "cfb26-ncaa-rivalry-none-v1",
    rivalry?.board ?? NCAA_EGGBOWL_BOARD,
  );

  if (!rivalry) {
    return (
      <div className="panel ncaa-stub">
        <p className="ncaa-stub-kicker">Head-to-head series</p>
        <h2>Rivalries</h2>
        <p>Pick a rivalry to open its year-by-year board. More series can be added later.</p>
      </div>
    );
  }

  return (
    <div className="ncaa-rivalries">
      <div className="ncaa-rivalry-bar">
        <label htmlFor="ncaa-rivalry-select">Rivalry</label>
        <select
          id="ncaa-rivalry-select"
          value={rivalry.id}
          onChange={(event) => setRivalryId(event.target.value)}
        >
          {NCAA_RIVALRIES.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
        <p className="ncaa-rivalry-kicker">{rivalry.kicker}</p>
      </div>
      <NcaaBoardView key={rivalry.id} board={rivalry.board} memory={memory} />
    </div>
  );
}
