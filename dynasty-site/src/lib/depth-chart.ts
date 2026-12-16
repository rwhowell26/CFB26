import type { DynastyState } from "./dynasty";
import type { RedshirtMark, RosterPlayer } from "./book";

export const CHART_POSITIONS = [
  "QB",
  "HB",
  "WR",
  "TE",
  "LT",
  "LG",
  "C",
  "RG",
  "RT",
  "LE",
  "RE",
  "DT",
  "Sam",
  "Mike",
  "Will",
  "CB",
  "FS",
  "SS",
  "K",
  "P",
] as const;

const ALIASES: Record<string, string> = {
  RB: "HB",
  FB: "HB",
  PK: "K",
  EDGE: "LE",
  DE: "LE",
  NT: "DT",
  LOLB: "Sam",
  SAM: "Sam",
  OLB: "Sam",
  MLB: "Mike",
  MIKE: "Mike",
  ILB: "Mike",
  ROLB: "Will",
  WILL: "Will",
};

/** Seasons after this one. A senior has none left after the year on the chart. */
const CLASS_YEARS: Record<string, number> = {
  FR: 3,
  SO: 2,
  JR: 1,
  SR: 0,
  "R-FR": 3,
  "R-SO": 2,
  "R-JR": 1,
  "R-SR": 0,
};

const POSITION_PATTERN =
  "QB|HB|RB|FB|WR|TE|LT|LG|C|RG|RT|LE|RE|DT|NT|DE|EDGE|LOLB|ROLB|MLB|OLB|ILB|SAM|MIKE|WILL|CB|FS|SS|PK|K|P";

export type DepthRead = {
  position: string;
  name: string;
  overall: string;
  seasonsLeft: number | null;
  /** Null when the picture did not say whether he has used a redshirt. */
  redshirt: RedshirtMark | null;
  depth: number;
};

export function chartPosition(raw: string): string {
  const key = raw.trim().toUpperCase().replace(/\./g, "");
  if (key === "") return "ATH";
  return ALIASES[key] ?? key;
}

export function chartGroups(players: RosterPlayer[]): { position: string; players: RosterPlayer[] }[] {
  const groups = new Map<string, RosterPlayer[]>();
  for (const player of players) {
    const position = chartPosition(player.position);
    const list = groups.get(position) ?? [];
    list.push({ ...player, position });
    groups.set(position, list);
  }
  for (const list of groups.values()) {
    list.sort((a, b) => a.depth - b.depth || a.name.localeCompare(b.name));
  }
  const known = CHART_POSITIONS.filter((position) => groups.has(position));
  const extra = [...groups.keys()].filter((position) => !(CHART_POSITIONS as readonly string[]).includes(position)).sort();
  return [...known, ...extra].map((position) => ({ position, players: groups.get(position) ?? [] }));
}

export function numberDepth(players: RosterPlayer[]): RosterPlayer[] {
  const groups = new Map<string, RosterPlayer[]>();
  for (const player of players) {
    const position = chartPosition(player.position);
    const list = groups.get(position) ?? [];
    list.push({ ...player, position });
    groups.set(position, list);
  }
  const ordered: RosterPlayer[] = [];
  for (const list of groups.values()) {
    const sorted = [...list].sort((a, b) => (a.depth || 99) - (b.depth || 99) || a.name.localeCompare(b.name));
    sorted.forEach((player, index) => ordered.push({ ...player, depth: index + 1 }));
  }
  return ordered;
}

export function nextDepth(players: RosterPlayer[], position: string): number {
  const key = chartPosition(position);
  return players.filter((player) => chartPosition(player.position) === key).reduce((max, player) => Math.max(max, player.depth), 0) + 1;
}

export function shiftDepth(players: RosterPlayer[], id: string, direction: -1 | 1): RosterPlayer[] {
  const player = players.find((item) => item.id === id);
  if (!player) return players;
  const position = chartPosition(player.position);
  const mates = players
    .filter((item) => chartPosition(item.position) === position && item.committedNext === player.committedNext)
    .sort((a, b) => a.depth - b.depth || a.name.localeCompare(b.name));
  const index = mates.findIndex((item) => item.id === id);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= mates.length) return players;
  const reordered = mates.slice();
  const [moved] = reordered.splice(index, 1);
  reordered.splice(target, 0, moved);
  const depthById = new Map(reordered.map((item, itemIndex) => [item.id, itemIndex + 1]));
  return players.map((item) => (depthById.has(item.id) ? { ...item, depth: depthById.get(item.id) ?? item.depth } : item));
}

/** Text from a depth-chart picture, one player per line once a position is known. */
export function parseDepthChart(text: string): DepthRead[] {
  const counts = new Map<string, number>();
  const rows: DepthRead[] = [];
  let current = "";
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/[|]/g, " ").replace(/\s+/g, " ").trim();
    if (line === "" || /^(offense|defense|depth chart|depth|starter|starters|overall|ovr|name|pos|position)$/i.test(line)) continue;
    const positioned = line.match(new RegExp(`^(${POSITION_PATTERN})\\b[\\s.:\\-]*([\\s\\S]*)$`, "i"));
    let rest = line;
    let position = current;
    if (positioned) {
      position = chartPosition(positioned[1]);
      current = position;
      rest = positioned[2].trim();
      if (rest === "") continue;
    }
    if (position === "") continue;
    const parsed = parsePlayerRest(rest);
    if (!parsed) continue;
    const depth = (counts.get(position) ?? 0) + 1;
    counts.set(position, depth);
    rows.push({ position, depth, ...parsed });
  }
  return rows;
}

export function draftDepthChart(existing: RosterPlayer[], text: string): RosterPlayer[] {
  const used = new Set<string>();
  return parseDepthChart(text).map((row, index) => {
    const match = existing.find(
      (player) => !player.committedNext && !used.has(player.id) && player.name.trim().toLowerCase() === row.name.toLowerCase(),
    );
    if (match) used.add(match.id);
    return {
      id: match?.id || `read-${index + 1}`,
      position: row.position,
      name: row.name,
      nil: match?.nil ?? "",
      overall: row.overall || match?.overall || "",
      seasonsLeft: row.seasonsLeft ?? match?.seasonsLeft ?? null,
      redshirt: row.redshirt ?? match?.redshirt ?? "none",
      depth: row.depth,
      committedNext: false,
      portal: match?.portal ?? false,
      fromSchool: match?.fromSchool ?? "",
      classYear: match?.classYear ?? null,
      departure: match?.departure ?? null,
    };
  });
}

export function applyDepthRoster(
  state: DynastyState,
  target: { kind: "live" } | { kind: "year"; year: number },
  incoming: RosterPlayer[],
): DynastyState {
  const players = numberDepth(
    incoming
      .filter((player) => player.name.trim() !== "")
      .map((player) => ({ ...player, name: player.name.trim(), committedNext: false })),
  );
  if (target.kind === "live") {
    return { ...state, roster: [...players, ...state.roster.filter((player) => player.committedNext)] };
  }
  const snapshot = { year: target.year, players };
  const rosterHistory = state.rosterHistory.some((item) => item.year === target.year)
    ? state.rosterHistory.map((item) => (item.year === target.year ? snapshot : item))
    : [...state.rosterHistory, snapshot].sort((a, b) => a.year - b.year);
  return { ...state, rosterHistory };
}

function parsePlayerRest(rest: string): Pick<DepthRead, "name" | "overall" | "seasonsLeft" | "redshirt"> | null {
  let body = rest.replace(/^#?\d{1,2}\s+/, "");
  let seasonsLeft: number | null = null;
  let redshirt: RedshirtMark | null = null;
  const classMatch = body.match(/\b(R-FR|R-SO|R-JR|R-SR|RS|FR|SO|JR|SR)\b/i);
  if (classMatch) {
    const token = classMatch[1].toUpperCase();
    if (token === "RS") redshirt = "this-year";
    else {
      seasonsLeft = CLASS_YEARS[token] ?? null;
      if (token.startsWith("R-")) redshirt = "used";
    }
    body = body.replace(classMatch[0], " ");
  }
  let overall = "";
  const rating = body.match(/\b(\d{2})\b/);
  if (rating) {
    const value = Number(rating[1]);
    if (value >= 40 && value <= 99) {
      overall = rating[1];
      body = body.replace(rating[0], " ");
    }
  }
  const name = body.replace(/[^A-Za-z .'\-]/g, " ").replace(/\s+/g, " ").trim();
  if (name.length < 2) return null;
  if (/^(offense|defense|depth|chart|starter|backup|overall|player|position)$/i.test(name)) return null;
  return { name, overall, seasonsLeft, redshirt };
}
