"use client";

import { useState } from "react";
import {
  NcaaAccTab,
  NcaaBig12Tab,
  NcaaBigTenTab,
  NcaaNationalTab,
  NcaaSecTab,
} from "@/components/NcaaNationalTab";
import { NcaaRivalriesTab } from "@/components/NcaaRivalriesTab";
import {
  NCAA_ACC_BOARD,
  NCAA_BIG12_BOARD,
  NCAA_BIGTEN_BOARD,
  NCAA_NATIONAL_BOARD,
  NCAA_PAGES,
  NCAA_SEC_BOARD,
  totalTitles,
  type NcaaBoard,
  type NcaaPageId,
} from "@/lib/ncaa-championships";
import { useNcaaStoredBoard } from "@/lib/ncaa-board-storage";
import { useNcaaNational } from "@/lib/ncaa-national-storage";
import { useNcaaSec } from "@/lib/ncaa-sec-storage";

function SheetStub({
  kicker,
  title,
  copy,
}: {
  kicker: string;
  title: string;
  copy: string;
}) {
  return (
    <div className="panel ncaa-stub">
      <p className="ncaa-stub-kicker">{kicker}</p>
      <h2>{title}</h2>
      <p>{copy}</p>
      <p className="ncaa-stub-note">This board will live here next.</p>
    </div>
  );
}

const BOARD_PAGES: NcaaPageId[] = ["national", "acc", "sec", "big12", "bigten", "rivalries"];

function boardForPage(page: NcaaPageId): NcaaBoard | null {
  if (page === "national") return NCAA_NATIONAL_BOARD;
  if (page === "acc") return NCAA_ACC_BOARD;
  if (page === "sec") return NCAA_SEC_BOARD;
  if (page === "big12") return NCAA_BIG12_BOARD;
  if (page === "bigten") return NCAA_BIGTEN_BOARD;
  return null;
}

export function NcaaApp() {
  const [page, setPage] = useState<NcaaPageId>("national");
  const { overrides } = useNcaaNational();
  const { overrides: secOverrides } = useNcaaSec();
  const { overrides: accOverrides } = useNcaaStoredBoard("cfb26-ncaa-acc-v1", NCAA_ACC_BOARD);
  const { overrides: big12Overrides } = useNcaaStoredBoard("cfb26-ncaa-big12-v1", NCAA_BIG12_BOARD);
  const { overrides: bigtenOverrides } = useNcaaStoredBoard("cfb26-ncaa-bigten-v1", NCAA_BIGTEN_BOARD);
  const board = boardForPage(page);
  const boardLayout = BOARD_PAGES.includes(page);
  const crowns =
    page === "acc"
      ? totalTitles(accOverrides, null, NCAA_ACC_BOARD)
      : page === "sec"
      ? totalTitles(secOverrides, null, NCAA_SEC_BOARD)
      : page === "big12"
        ? totalTitles(big12Overrides, null, NCAA_BIG12_BOARD)
        : page === "bigten"
          ? totalTitles(bigtenOverrides, null, NCAA_BIGTEN_BOARD)
          : totalTitles(overrides);
  const copy = board?.copy ?? NCAA_NATIONAL_BOARD.copy;

  return (
    <div className={`app-shell ncaa-mode${boardLayout ? " is-national" : ""}`}>
      <header className="topbar">
        <div className="brand-block">
          <p className="brand">NCAA</p>
          <h1>
            {page === "rivalries" ? "Rivalries" : board ? copy.headline : "Division I championships"}
          </h1>
          <p className="tagline">
            {page === "rivalries" ? (
              <>Head-to-head series boards · pick a rivalry below</>
            ) : board ? (
              <>
                {copy.taglineLead} · {crowns.toLocaleString()} crowns · {copy.era}
              </>
            ) : (
              <>Team titles from Reed&apos;s National board</>
            )}
          </p>
        </div>
      </header>

      <nav className="tabs" aria-label="NCAA championship boards">
        {NCAA_PAGES.map((item) => (
          <button
            key={item.id}
            type="button"
            className={page === item.id ? "active" : ""}
            onClick={() => setPage(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {page === "national" ? (
        <NcaaNationalTab />
      ) : page === "big3" ? (
        <SheetStub
          kicker="Football · basketball · baseball"
          title="Big 3"
          copy="The three-sport year-by-year board from the spreadsheet."
        />
      ) : page === "acc" ? (
        <NcaaAccTab />
      ) : page === "sec" ? (
        <NcaaSecTab />
      ) : page === "big12" ? (
        <NcaaBig12Tab />
      ) : page === "bigten" ? (
        <NcaaBigTenTab />
      ) : (
        <NcaaRivalriesTab />
      )}
    </div>
  );
}
