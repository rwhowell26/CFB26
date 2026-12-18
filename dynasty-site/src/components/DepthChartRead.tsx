"use client";

import { useState } from "react";
import { eligibilityNote, type RosterPlayer } from "@/lib/book";
import { CHART_POSITIONS, draftDepthChart } from "@/lib/depth-chart";
import { readDepthChartPictures } from "@/lib/read-depth-chart";

export function DepthChartRead({ existing, onApply }: { existing: RosterPlayer[]; onApply: (players: RosterPlayer[]) => void }) {
  const [previews, setPreviews] = useState<string[]>([]);
  const [rows, setRows] = useState<RosterPlayer[] | null>(null);
  const [status, setStatus] = useState("");

  const setRow = (id: string, patch: Partial<RosterPlayer>) => {
    setRows((current) => current?.map((row) => (row.id === id ? { ...row, ...patch } : row)) ?? null);
  };

  return (
    <section className="panel" aria-label="Depth chart photo">
      <div className="panel-header">
        <h2>Depth chart pictures</h2>
        <p>Upload the pictures for this year. Names, positions, depth order, and overall are read from them. Correct the list, then update the roster.</p>
      </div>
      <input
        type="file"
        accept="image/*"
        multiple
        aria-label="Upload depth chart pictures"
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = "";
          if (files.length === 0) return;
          setStatus("Reading the depth chart…");
          setRows(null);
          setPreviews(files.map((file) => URL.createObjectURL(file)));
          void readDepthChartPictures(files)
            .then((text) => {
              const draft = draftDepthChart(existing, text);
              setRows(draft);
              setStatus(draft.length === 0 ? "Nothing on that picture matched a depth chart. Try a closer shot." : "");
            })
            .catch(() => {
              setRows([]);
              setStatus("The picture could not be read. Try a closer shot.");
            });
        }}
      />
      {status ? <p>{status}</p> : null}
      {previews.length > 0 ? (
        <div className="book-photo">
          {previews.map((src) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={src} src={src} alt="Uploaded depth chart" />
          ))}
        </div>
      ) : null}
      {rows && rows.length > 0 ? (
        <>
          <div className="book-table-wrap">
            <table className="book-table">
              <thead>
                <tr>
                  <th>Depth</th>
                  <th>Pos</th>
                  <th>Player</th>
                  <th>OVR</th>
                  <th>NIL</th>
                  <th>Years remaining</th>
                  <th>Redshirt</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>{row.depth}</td>
                    <td>
                      <select aria-label={`Read position for ${row.name || "player"}`} value={row.position} onChange={(event) => setRow(row.id, { position: event.target.value })}>
                        {CHART_POSITIONS.map((position) => (
                          <option key={position} value={position}>
                            {position}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input aria-label={`Read name ${row.depth} ${row.position}`} value={row.name} onChange={(event) => setRow(row.id, { name: event.target.value })} />
                    </td>
                    <td>
                      <input aria-label={`Read overall ${row.name || row.position}`} value={row.overall} onChange={(event) => setRow(row.id, { overall: event.target.value })} />
                    </td>
                    <td>
                      <input aria-label={`Read NIL ${row.name || row.position}`} value={row.nil} onChange={(event) => setRow(row.id, { nil: event.target.value })} />
                    </td>
                    <td>
                      <div className="book-from">
                        <input
                          aria-label={`Read years remaining after this season ${row.name || row.position}`}
                          inputMode="numeric"
                          value={row.seasonsLeft ?? ""}
                          onChange={(event) => {
                            const raw = event.target.value;
                            if (raw === "") {
                              setRow(row.id, { seasonsLeft: null });
                              return;
                            }
                            if (!/^\d$/.test(raw)) return;
                            setRow(row.id, { seasonsLeft: Number(raw) });
                          }}
                        />
                        {eligibilityNote(row) ? <span>{eligibilityNote(row)}</span> : null}
                      </div>
                    </td>
                    <td>
                      <select
                        aria-label={`Read redshirt ${row.name || row.position}`}
                        value={row.redshirt}
                        onChange={(event) => {
                          const redshirt = event.target.value === "used" || event.target.value === "this-year" ? event.target.value : "none";
                          setRow(row.id, { redshirt });
                        }}
                      >
                        <option value="none">Has redshirt</option>
                        <option value="used">Already used</option>
                        <option value="this-year">Redshirting this year</option>
                      </select>
                    </td>
                    <td>
                      <button type="button" className="ghost-btn" onClick={() => setRows((current) => current?.filter((item) => item.id !== row.id) ?? null)}>
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="top-actions">
            <button
              type="button"
              className="primary-btn"
              onClick={() => {
                onApply(rows);
                setRows(null);
                setPreviews([]);
                setStatus("Roster updated from the depth chart.");
              }}
            >
              Update roster
            </button>
            <button
              type="button"
              className="ghost-btn"
              onClick={() => {
                setRows(null);
                setPreviews([]);
                setStatus("");
              }}
            >
              Cancel
            </button>
          </div>
        </>
      ) : null}
    </section>
  );
}
