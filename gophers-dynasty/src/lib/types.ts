export const BOARDS = ["roster", "hs", "portal", "commit"] as const;
export type Board = (typeof BOARDS)[number];

export const CLASS_YEARS = [
  "FR",
  "RS-FR",
  "SO",
  "RS-SO",
  "JR",
  "RS-JR",
  "SR",
  "RS-SR",
] as const;
export type ClassYear = (typeof CLASS_YEARS)[number];

export const POSITIONS = [
  "QB",
  "HB",
  "FB",
  "WR",
  "TE",
  "LT",
  "LG",
  "C",
  "RG",
  "RT",
  "LEDGE",
  "DT",
  "REDGE",
  "SAM",
  "MIKE",
  "WILL",
  "CB",
  "FS",
  "SS",
  "K",
  "P",
] as const;
export type Position = (typeof POSITIONS)[number];

export type Player = {
  id: string;
  name: string;
  position: Position;
  overall: number;
  classYear: ClassYear;
  yearsLeft: number;
  depth: number;
  nil: number;
  board: Board;
};

export type DynastyStore = {
  schemaVersion: number;
  season: number;
  players: Player[];
};

export type AdvanceYearResult = {
  store: DynastyStore;
  graduated: Player[];
  enrolled: Player[];
};
