"use client";

import { useState } from "react";
import { NcaaNationalTab } from "@/components/NcaaNationalTab";
import {
  NCAA_PAGES,
  totalTitles,
  type NcaaPageId,
} from "@/lib/ncaa-championships";
import { useNcaaNational } from "@/lib/ncaa-national-storage";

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
  const crowns = totalTitles(overrides);

  return (
    <div className={`app-shell ncaa-mode${page === "national" ? " is-national" : ""}`}>
      <header className="topbar">
        <div className="brand-block">
          <p className="brand">NCAA</p>
          <h1>Division I championships</h1>
          <p className="tagline">
            Team titles from Reed&apos;s National board · {crowns.toLocaleString()}
            {" "}
            crowns · 1869 to now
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
        <SheetStub
          kicker="Conference titles"
          title="SEC"
          copy="Southeastern Conference championships, same decade layout as National."
        />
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
