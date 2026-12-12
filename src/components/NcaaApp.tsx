"use client";

import { useState } from "react";
import { NcaaNationalTab, NcaaSecTab } from "@/components/NcaaNationalTab";
import {
  NCAA_PAGES,
  NCAA_SEC_BOARD,
  totalTitles,
  type NcaaPageId,
} from "@/lib/ncaa-championships";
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

export function NcaaApp() {
  const [page, setPage] = useState<NcaaPageId>("national");
  const { overrides } = useNcaaNational();
  const { overrides: secOverrides } = useNcaaSec();
  const nationalCrowns = totalTitles(overrides);
  const secCrowns = totalTitles(secOverrides, null, NCAA_SEC_BOARD);
  const boardLayout = page === "national" || page === "sec";

  return (
    <div className={`app-shell ncaa-mode${boardLayout ? " is-national" : ""}`}>
      <header className="topbar">
        <div className="brand-block">
          <p className="brand">NCAA</p>
          <h1>{page === "sec" ? "SEC championships" : "Division I championships"}</h1>
          <p className="tagline">
            {page === "sec" ? (
              <>
                Conference titles from Reed&apos;s SEC board · {secCrowns.toLocaleString()}
                {" "}
                crowns · 1933 to now
              </>
            ) : (
              <>
                Team titles from Reed&apos;s National board · {nationalCrowns.toLocaleString()}
                {" "}
                crowns · 1869 to now
              </>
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
        <SheetStub
          kicker="Conference titles"
          title="ACC"
          copy="Atlantic Coast Conference championships, same decade layout as National."
        />
      ) : page === "sec" ? (
        <NcaaSecTab />
      ) : (
        <SheetStub
          kicker="Ole Miss · Mississippi State"
          title="Egg Bowl"
          copy="The Egg Bowl series board from the spreadsheet."
        />
      )}
    </div>
  );
}
