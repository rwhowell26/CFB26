import type { Board, Position } from "./types";

export const POSITION_LABEL: Record<Position, string> = {
  QB: "Quarterback",
  HB: "Halfback",
  FB: "Fullback",
  WR: "Wide Receiver",
  TE: "Tight End",
  LT: "Left Tackle",
  LG: "Left Guard",
  C: "Center",
  RG: "Right Guard",
  RT: "Right Tackle",
  LEDGE: "Left Edge",
  DT: "Defensive Tackle",
  REDGE: "Right Edge",
  SAM: "Sam",
  MIKE: "Mike",
  WILL: "Will",
  CB: "Corner",
  FS: "Free Safety",
  SS: "Strong Safety",
  K: "Kicker",
  P: "Punter",
};

export const POSITION_GROUPS: Array<{ id: string; label: string; positions: Position[] }> = [
  {
    id: "offense",
    label: "Offense",
    positions: ["QB", "HB", "FB", "WR", "TE", "LT", "LG", "C", "RG", "RT"],
  },
  {
    id: "defense",
    label: "Defense",
    positions: ["LEDGE", "DT", "REDGE", "SAM", "MIKE", "WILL", "CB", "FS", "SS"],
  },
  {
    id: "st",
    label: "Special teams",
    positions: ["K", "P"],
  },
];

export const BOARD_LABEL: Record<Board, string> = {
  roster: "Roster",
  hs: "Recruiting",
  portal: "Portal",
  commit: "Incoming",
};

export const SCHOLARSHIP_CAP = 85;

export function unitForPosition(position: Position): "offense" | "defense" | "st" {
  if (POSITION_GROUPS[0].positions.includes(position)) return "offense";
  if (POSITION_GROUPS[1].positions.includes(position)) return "defense";
  return "st";
}
