"use client";

import { useCallback, useEffect, useState } from "react";
import { BasketballApp } from "@/components/BasketballApp";
import { NcaaApp } from "@/components/NcaaApp";
import { DynastyApp } from "@/components/DynastyApp";
import { RankingApp } from "@/components/RankingApp";
import { SportSwitcher } from "@/components/SportSwitcher";
import { WorldCupApp } from "@/components/WorldCupApp";
import { SPORT_STORAGE_KEY, type SportId } from "@/lib/cbb-season";

function readSport(): SportId {
  if (typeof window === "undefined") return "cfb";
  const stored = window.localStorage.getItem(SPORT_STORAGE_KEY);
  if (stored === "cbb" || stored === "wc" || stored === "ncaa" || stored === "dynasty") return stored;
  return "cfb";
}

export function SportApp() {
  const [sport, setSport] = useState<SportId>("cfb");

  useEffect(() => {
    setSport(readSport());
  }, []);

  const changeSport = useCallback((next: SportId) => {
    setSport(next);
    window.localStorage.setItem(SPORT_STORAGE_KEY, next);
  }, []);

  return (
    <>
      <SportSwitcher sport={sport} onChange={changeSport} />
      {sport === "cbb" ? (
        <BasketballApp />
      ) : sport === "wc" ? (
        <WorldCupApp />
      ) : sport === "ncaa" ? (
        <NcaaApp />
      ) : sport === "dynasty" ? (
        <DynastyApp />
      ) : (
        <RankingApp />
      )}
    </>
  );
}
