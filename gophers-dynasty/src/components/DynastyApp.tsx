"use client";

import { useMemo, useState } from "react";
import { BlockM } from "@/components/BlockM";
import {
  addPlayer,
  advanceYear,
  commitPlayer,
  defaultsForBoard,
  enrollPlayer,
  formatNil,
  nilTotal,
  playersOn,
  removePlayer,
  updatePlayer,
} from "@/lib/dynasty";
import { BOARD_LABEL, POSITION_GROUPS, POSITION_LABEL, SCHOLARSHIP_CAP, unitForPosition } from "@/lib/positions";
import { useDynastyStore } from "@/lib/storage";
import { BOARDS, CLASS_YEARS, POSITIONS, type Board, type Player, type Position } from "@/lib/types";

const BOARD_HELP: Record<Board, string> = {
  roster: "Current scholarship players. Empty groups stay visible so you can fill the depth chart.",
  hs: "High school board. Commit a prospect to park him on Incoming until Advance Year.",
  portal: "Portal targets. Same commit flow as recruiting.",
  commit: "Signed class. They join the roster when you advance the year, or enroll now.",
};

export function DynastyApp() {
  const [store, setStore] = useDynastyStore();
  const [board, setBoard] = useState<Board>("roster");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Partial<Player> | "new" | null>(null);
  const [advanceOpen, setAdvanceOpen] = useState(false);
  const listed = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return playersOn(store, board).filter((player) => {
      if (!needle) return true;
      return `${player.name} ${player.position} ${POSITION_LABEL[player.position]}`.toLowerCase().includes(needle);
    });
  }, [store, board, search]);
  const roster = useMemo(() => playersOn(store, "roster"), [store]);
  const preview = useMemo(() => advanceYear(store), [store]);
  const unitNil = useMemo(() => {
    const totals = { offense: 0, defense: 0, st: 0 };
    for (const player of roster) totals[unitForPosition(player.position)] += player.nil;
    return totals;
  }, [roster]);

  const openNew = (position?: Position) => {
    const defaults = defaultsForBoard(board);
    setEditing({
      ...defaults,
      name: "",
      position: position ?? "QB",
      depth: 1,
      board,
    });
  };

  return (
    <div className="shell">
      <header className="masthead">
        <div className="brand-row">
          <BlockM className="block-m" />
          <div>
            <p className="ski">Ski-U-Mah</p>
            <h1>Minnesota</h1>
            <p className="sub">Gophers · CFB 27 dynasty</p>
          </div>
        </div>
        <div className="season-chip">
          <span>Season</span>
          <strong>{store.season}</strong>
        </div>
      </header>

      <section className="kpis">
        <div className="kpi">
          <span>Roster NIL</span>
          <strong>{formatNil(nilTotal(roster))}</strong>
        </div>
        <div className="kpi">
          <span>Scholarships</span>
          <strong>
            {roster.length}/{SCHOLARSHIP_CAP}
          </strong>
        </div>
        <div className="kpi">
          <span>Offense NIL</span>
          <strong>{formatNil(unitNil.offense)}</strong>
        </div>
        <div className="kpi">
          <span>Defense NIL</span>
          <strong>{formatNil(unitNil.defense)}</strong>
        </div>
      </section>

      <nav className="tabs" aria-label="Boards">
        {BOARDS.map((id) => (
          <button key={id} type="button" className={board === id ? "active" : ""} onClick={() => setBoard(id)}>
            {BOARD_LABEL[id]} {playersOn(store, id).length}
          </button>
        ))}
      </nav>

      <div className="toolbar">
        <input
          type="search"
          placeholder={`Search ${BOARD_LABEL[board].toLowerCase()} names or positions`}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <button type="button" className="gold-btn" onClick={() => openNew()}>
          Add {board === "roster" ? "player" : board === "commit" ? "signee" : "target"}
        </button>
        <button type="button" className="ghost" onClick={() => setAdvanceOpen(true)}>
          Advance year
        </button>
      </div>
      <p className="hint">{BOARD_HELP[board]}</p>

      {POSITION_GROUPS.map((group) => (
        <section key={group.id} className="unit">
          <h2>{group.label}</h2>
          <div className="pos-grid">
            {group.positions.map((position) => {
              const people = listed.filter((player) => player.position === position);
              const allAtPos = playersOn(store, board).filter((player) => player.position === position);
              return (
                <article key={position} className="pos-card">
                  <div className="pos-head">
                    <h3>{position}</h3>
                    <em>
                      {POSITION_LABEL[position]}
                      {allAtPos.length ? ` · ${formatNil(nilTotal(allAtPos))} NIL` : ""}
                    </em>
                  </div>
                  <ul className="player-list">
                    {people.map((player) => (
                      <li key={player.id}>
                        <button type="button" className="player-row" onClick={() => setEditing(player)}>
                          <span className="depth">{player.depth}</span>
                          <span className="name">{player.name}</span>
                          <span className="ovr">{player.overall}</span>
                          <span className="meta">{player.classYear}</span>
                          <span className="meta yrs">{player.yearsLeft} yr</span>
                          <span className="nil">{formatNil(player.nil)}</span>
                        </button>
                      </li>
                    ))}
                    {!allAtPos.length ? (
                      <li>
                        <button type="button" className="empty-slot" onClick={() => openNew(position)}>
                          + Open {position} {board === "roster" ? "scholarship" : "spot"}
                        </button>
                      </li>
                    ) : null}
                  </ul>
                </article>
              );
            })}
          </div>
        </section>
      ))}

      {editing ? (
        <PlayerEditor
          key={editing === "new" ? "new" : (editing.id ?? "draft")}
          seed={editing === "new" ? null : editing}
          board={board}
          onClose={() => setEditing(null)}
          onSave={(player) => {
            if (player.id && store.players.some((item) => item.id === player.id)) {
              setStore(updatePlayer(store, player.id, player));
            } else {
              setStore(addPlayer(store, { ...defaultsForBoard(board), ...player, board: player.board ?? board }));
            }
            setEditing(null);
          }}
          onCommit={(id) => {
            setStore(commitPlayer(store, id));
            setEditing(null);
          }}
          onEnroll={(id) => {
            setStore(enrollPlayer(store, id));
            setEditing(null);
          }}
          onRemove={(id) => {
            setStore(removePlayer(store, id));
            setEditing(null);
          }}
        />
      ) : null}

      {advanceOpen ? (
        <div className="backdrop" onClick={() => setAdvanceOpen(false)} role="presentation">
          <div className="modal" role="dialog" aria-labelledby="advance-title" onClick={(event) => event.stopPropagation()}>
            <div className="modal-head">
              <div>
                <h2 id="advance-title">Advance to {store.season + 1}</h2>
                <p className="hint">Seniors with one year left leave. Incoming signees join the roster. Recruiting and portal boards stay.</p>
              </div>
              <button type="button" className="ghost" onClick={() => setAdvanceOpen(false)}>
                Close
              </button>
            </div>
            <p>
              <strong>{preview.graduated.length}</strong> graduating · <strong>{preview.enrolled.length}</strong> enrolling
            </p>
            {preview.graduated.length ? (
              <ul className="advance-list">
                {preview.graduated.map((player) => (
                  <li key={player.id}>
                    {player.name} · {player.position} · {player.classYear}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="hint">Nobody is in their last year of eligibility.</p>
            )}
            {preview.enrolled.length ? (
              <ul className="advance-list">
                {preview.enrolled.map((player) => (
                  <li key={`in-${player.id}`}>Incoming {player.name} at {player.position}</li>
                ))}
              </ul>
            ) : null}
            <div className="modal-actions">
              <button
                type="button"
                className="gold-btn"
                onClick={() => {
                  setStore(preview.store);
                  setAdvanceOpen(false);
                  setBoard("roster");
                }}
              >
                Advance year
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function PlayerEditor({
  seed,
  board,
  onClose,
  onSave,
  onCommit,
  onEnroll,
  onRemove,
}: {
  seed: Partial<Player> | null;
  board: Board;
  onClose: () => void;
  onSave: (player: Partial<Player> & Pick<Player, "name" | "position" | "overall" | "classYear" | "yearsLeft" | "depth" | "nil" | "board">) => void;
  onCommit: (id: string) => void;
  onEnroll: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const defaults = defaultsForBoard(seed?.board ?? board);
  const [name, setName] = useState(seed?.name ?? "");
  const [position, setPosition] = useState<Position>(seed?.position ?? "QB");
  const [overall, setOverall] = useState(seed?.overall ?? defaults.overall);
  const [classYear, setClassYear] = useState(seed?.classYear ?? defaults.classYear);
  const [yearsLeft, setYearsLeft] = useState(seed?.yearsLeft ?? defaults.yearsLeft);
  const [depth, setDepth] = useState(seed?.depth ?? 1);
  const [nil, setNil] = useState(seed?.nil ?? 0);
  const [playerBoard, setPlayerBoard] = useState<Board>(seed?.board ?? board);

  return (
    <div className="backdrop" onClick={onClose} role="presentation">
      <form
        className="modal"
        role="dialog"
        aria-labelledby="player-title"
        onClick={(event) => event.stopPropagation()}
        onSubmit={(event) => {
          event.preventDefault();
          onSave({
            id: seed?.id,
            name,
            position,
            overall,
            classYear,
            yearsLeft,
            depth,
            nil,
            board: playerBoard,
          });
        }}
      >
        <div className="modal-head">
          <h2 id="player-title">{seed?.id ? seed.name : `Add ${BOARD_LABEL[board].toLowerCase()}`}</h2>
          <button type="button" className="ghost" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="form-grid">
          <label className="full">
            Name
            <input value={name} onChange={(event) => setName(event.target.value)} required autoFocus />
          </label>
          <label>
            Position
            <select value={position} onChange={(event) => setPosition(event.target.value as Position)}>
              {POSITIONS.map((item) => (
                <option key={item} value={item}>
                  {item} · {POSITION_LABEL[item]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Board
            <select value={playerBoard} onChange={(event) => setPlayerBoard(event.target.value as Board)}>
              {BOARDS.map((item) => (
                <option key={item} value={item}>
                  {BOARD_LABEL[item]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Overall
            <input type="number" min={40} max={99} value={overall} onChange={(event) => setOverall(Number(event.target.value))} />
          </label>
          <label>
            Class
            <select value={classYear} onChange={(event) => setClassYear(event.target.value as Player["classYear"])}>
              {CLASS_YEARS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label>
            Years left
            <input type="number" min={1} max={4} value={yearsLeft} onChange={(event) => setYearsLeft(Number(event.target.value))} />
          </label>
          <label>
            Depth / board rank
            <input type="number" min={1} max={20} value={depth} onChange={(event) => setDepth(Number(event.target.value))} />
          </label>
          <label>
            Current NIL
            <input
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              placeholder="185000"
              value={nil}
              onChange={(event) => setNil(Number(event.target.value))}
            />
          </label>
        </div>
        <div className="modal-actions">
          <button type="submit" className="gold-btn">
            Save
          </button>
          {seed?.id && (playerBoard === "hs" || playerBoard === "portal") ? (
            <button type="button" className="ghost" onClick={() => onCommit(seed.id!)}>
              Commit
            </button>
          ) : null}
          {seed?.id && playerBoard === "commit" ? (
            <button type="button" className="ghost" onClick={() => onEnroll(seed.id!)}>
              Enroll now
            </button>
          ) : null}
          {seed?.id ? (
            <button type="button" className="danger" onClick={() => onRemove(seed.id!)}>
              Remove
            </button>
          ) : null}
        </div>
      </form>
    </div>
  );
}
