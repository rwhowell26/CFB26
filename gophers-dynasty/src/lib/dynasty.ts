import type { AdvanceYearResult, Board, ClassYear, DynastyStore, Player, Position } from "./types";
import { CLASS_YEARS } from "./types";

export const STORE_SCHEMA_VERSION = 1;
export const DEFAULT_SEASON = 2026;

const NEXT_CLASS: Record<ClassYear, ClassYear> = {
  FR: "SO",
  "RS-FR": "RS-SO",
  SO: "JR",
  "RS-SO": "RS-JR",
  JR: "SR",
  "RS-JR": "RS-SR",
  SR: "SR",
  "RS-SR": "RS-SR",
};

export function emptyStore(season = DEFAULT_SEASON): DynastyStore {
  return {
    schemaVersion: STORE_SCHEMA_VERSION,
    season,
    players: [],
  };
}

export function clampYears(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(4, Math.max(1, Math.round(value)));
}

export function clampOverall(value: number): number {
  if (!Number.isFinite(value)) return 70;
  return Math.min(99, Math.max(40, Math.round(value)));
}

export function clampNil(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.round(value);
}

export function clampDepth(value: number): number {
  if (!Number.isFinite(value) || value < 1) return 1;
  return Math.round(value);
}

export function nextDepth(players: Player[], board: Board, position: Position): number {
  const depths = players
    .filter((player) => player.board === board && player.position === position)
    .map((player) => player.depth);
  return (depths.length ? Math.max(...depths) : 0) + 1;
}

export function playersOn(store: DynastyStore, board: Board): Player[] {
  return store.players
    .filter((player) => player.board === board)
    .sort((a, b) => {
      if (a.position !== b.position) return a.position.localeCompare(b.position);
      if (a.depth !== b.depth) return a.depth - b.depth;
      return b.overall - a.overall || a.name.localeCompare(b.name);
    });
}

export function nilTotal(players: Player[]): number {
  return players.reduce((sum, player) => sum + player.nil, 0);
}

export function formatNil(amount: number): string {
  return new Intl.NumberFormat("en-US").format(amount);
}

export function addPlayer(
  store: DynastyStore,
  input: Omit<Player, "id" | "depth"> & { id?: string; depth?: number },
): DynastyStore {
  const name = input.name.trim();
  if (!name) return store;
  const depth = input.depth ?? nextDepth(store.players, input.board, input.position);
  const player: Player = {
    id: input.id ?? crypto.randomUUID(),
    name,
    position: input.position,
    overall: clampOverall(input.overall),
    classYear: input.classYear,
    yearsLeft: clampYears(input.yearsLeft),
    depth: clampDepth(depth),
    nil: clampNil(input.nil),
    board: input.board,
  };
  return { ...store, players: [...store.players, player] };
}

export function updatePlayer(store: DynastyStore, id: string, patch: Partial<Player>): DynastyStore {
  return {
    ...store,
    players: store.players.map((player) => {
      if (player.id !== id) return player;
      const next = { ...player, ...patch, id: player.id };
      next.name = next.name.trim() || player.name;
      next.overall = clampOverall(next.overall);
      next.yearsLeft = clampYears(next.yearsLeft);
      next.depth = clampDepth(next.depth);
      next.nil = clampNil(next.nil);
      if (!CLASS_YEARS.includes(next.classYear)) next.classYear = player.classYear;
      return next;
    }),
  };
}

export function removePlayer(store: DynastyStore, id: string): DynastyStore {
  return { ...store, players: store.players.filter((player) => player.id !== id) };
}

export function commitPlayer(store: DynastyStore, id: string): DynastyStore {
  const player = store.players.find((item) => item.id === id);
  if (!player || (player.board !== "hs" && player.board !== "portal")) return store;
  return updatePlayer(store, id, {
    board: "commit",
    depth: nextDepth(
      store.players.filter((item) => item.id !== id),
      "commit",
      player.position,
    ),
  });
}

export function enrollPlayer(store: DynastyStore, id: string): DynastyStore {
  const player = store.players.find((item) => item.id === id);
  if (!player || player.board !== "commit") return store;
  return updatePlayer(store, id, {
    board: "roster",
    depth: nextDepth(
      store.players.filter((item) => item.id !== id),
      "roster",
      player.position,
    ),
  });
}

export function advanceClass(classYear: ClassYear): ClassYear {
  return NEXT_CLASS[classYear];
}

export function advanceYear(store: DynastyStore): AdvanceYearResult {
  const graduated: Player[] = [];
  const enrolled: Player[] = [];
  const kept: Player[] = [];

  for (const player of store.players) {
    if (player.board === "commit") {
      const onRoster: Player = {
        ...player,
        board: "roster",
        depth: nextDepth(kept, "roster", player.position),
      };
      enrolled.push(onRoster);
      kept.push(onRoster);
      continue;
    }
    if (player.board !== "roster") {
      kept.push(player);
      continue;
    }
    if (player.yearsLeft <= 1) {
      graduated.push(player);
      continue;
    }
    kept.push({
      ...player,
      yearsLeft: player.yearsLeft - 1,
      classYear: advanceClass(player.classYear),
    });
  }

  return {
    store: {
      ...store,
      season: store.season + 1,
      players: kept,
    },
    graduated,
    enrolled,
  };
}

export function defaultsForBoard(board: Board): Pick<Player, "classYear" | "yearsLeft" | "overall" | "nil"> {
  if (board === "hs" || board === "commit") {
    return { classYear: "FR", yearsLeft: 4, overall: 80, nil: 0 };
  }
  if (board === "portal") {
    return { classYear: "JR", yearsLeft: 2, overall: 82, nil: 0 };
  }
  return { classYear: "SO", yearsLeft: 3, overall: 80, nil: 0 };
}
