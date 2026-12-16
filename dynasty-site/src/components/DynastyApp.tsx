"use client";

import { useRef, useState } from "react";
import { SeasonBook } from "@/components/SeasonBook";
import { teamVars } from "@/lib/book";
import { exportDynastyJson, importDynastyJson } from "@/lib/dynasty";
import { useDynastyStore } from "@/lib/dynasty-storage";
import { teamById } from "@/lib/teams";

export function DynastyApp() {
  const [state, update] = useDynastyStore();
  const [notice, setNotice] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const activeBook = state.seasons[state.bookIndex] ?? state.seasons[0];

  const backup = () => {
    const blob = new Blob([exportDynastyJson(state)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${fileSlug(state.school)}-cfb27.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="dynasty-wash" style={teamVars(teamById(activeBook.teamId))}>
      <div className="app-shell dynasty">
        <header className="dynasty-head">
          <div>
            <p className="eyebrow">EA CFB 27</p>
            <h1 className="brand">Dynasty</h1>
            <p className="tagline">
              A blank season book for each school you take. Saved in this browser. Take a backup if you switch devices.
            </p>
          </div>
          <div className="top-actions">
            <button type="button" className="ghost-btn" onClick={backup}>
              Backup
            </button>
            <button type="button" className="ghost-btn" onClick={() => fileRef.current?.click()}>
              Restore
            </button>
            <input
              ref={fileRef}
              className="dynasty-file"
              type="file"
              accept="application/json,.json"
              aria-label="Restore a dynasty backup"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (!file) return;
                try {
                  const next = importDynastyJson(await file.text());
                  update(() => next);
                  setNotice(`Restored ${next.school || "the backup"}.`);
                } catch (error) {
                  setNotice(error instanceof Error ? error.message : "Could not restore that file.");
                }
              }}
            />
          </div>
        </header>
        {notice ? <p className="toast">{notice}</p> : null}
        <SeasonBook state={state} update={update} />
      </div>
    </div>
  );
}

function fileSlug(school: string): string {
  const slug = school.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return slug || "dynasty";
}
