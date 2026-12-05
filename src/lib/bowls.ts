import { shortConferenceName } from "./conferences";
import { isNotreDame } from "./playoff-race";
import type { BowlFlags, BowlPicks, BowlSlotFlags, Team } from "./types";

export type BowlAffiliation =
  | "acc"
  | "sec"
  | "bigten"
  | "big12"
  | "american"
  | "cusa"
  | "mac"
  | "mw"
  | "sunbelt"
  | "pac12"
  | "pac12-legacy"
  | "independent"
  | "g6"
  | "cfp";

export type BowlLastYear = {
  name: string;
  abbr: string;
  wins: number;
  losses: number;
};

export type BowlSlot = {
  affiliations: BowlAffiliation[];
  lastYear?: BowlLastYear;
  /** Empty-slot copy, used for CFP seeds. */
  label?: string;
};

export type BowlGame = {
  id: string;
  name: string;
  date: string;
  kickoffEt: string;
  network: string;
  stadium: string;
  city: string;
  /** Prior name when this game was rebranded. */
  predecessor?: string;
  slots: [BowlSlot, BowlSlot];
};

export type RecordMap = Map<string, { wins: number; losses: number }>;

export type BowlPickerRow = {
  team: Team;
  record: { wins: number; losses: number };
  tieIn: boolean;
  assignedBowlId: string | null;
  locked: boolean;
};

export type BowlBoard = {
  picks: BowlPicks;
  flags: BowlFlags;
};

/** Former Pac-12 members still assigned to Pac-12 Legacy bowl slots. */
export const PAC12_LEGACY_IDS = new Set([
  "9", // Arizona State
  "12", // Arizona
  "24", // Stanford
  "25", // California
  "26", // UCLA
  "30", // USC
  "38", // Colorado
  "254", // Utah
  "264", // Washington
  "2483", // Oregon
]);

const AFFILIATION_LABEL: Record<BowlAffiliation, string> = {
  acc: "ACC",
  sec: "SEC",
  bigten: "Big Ten",
  big12: "Big 12",
  american: "American",
  cusa: "CUSA",
  mac: "MAC",
  mw: "Mountain West",
  sunbelt: "Sun Belt",
  pac12: "Pac-12",
  "pac12-legacy": "Pac-12 Legacy",
  independent: "Independent",
  g6: "Group of 6",
  cfp: "CFP",
};

const G6_AFFILIATIONS: BowlAffiliation[] = [
  "american",
  "cusa",
  "mac",
  "mw",
  "sunbelt",
  "pac12",
];

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function ly(name: string, abbr: string, wins: number, losses: number): BowlLastYear {
  return { name, abbr, wins, losses };
}

function slot(affiliations: BowlAffiliation[], lastYear?: BowlLastYear, label?: string): BowlSlot {
  return {
    affiliations,
    ...(lastYear ? { lastYear } : {}),
    ...(label ? { label } : {}),
  };
}

function bowl(
  id: string,
  name: string,
  date: string,
  kickoffEt: string,
  network: string,
  stadium: string,
  city: string,
  left: BowlSlot,
  right: BowlSlot,
  predecessor?: string,
): BowlGame {
  return {
    id,
    name,
    date,
    kickoffEt,
    network,
    stadium,
    city,
    predecessor,
    slots: [left, right],
  };
}

/**
 * Official 2026-27 CFP slate, in kickoff order.
 * First-round windows and Jan. 1 quarterfinal times are assigned on Selection Day;
 * 8 vs 9 is listed on Friday because that was last year's Friday pairing.
 */
export const PLAYOFF_GAMES: BowlGame[] = [
  bowl(
    "cfp-fr-8-9",
    "CFP First Round · 8 vs 9",
    "2026-12-18",
    "8:00 PM",
    "ESPN",
    "Campus of No. 8",
    "TBD",
    slot(["cfp"], ly("Oklahoma", "OU", 10, 2), "No. 8"),
    slot(["cfp"], ly("Alabama", "ALA", 10, 3), "No. 9"),
  ),
  bowl(
    "cfp-fr-7-10",
    "CFP First Round · 7 vs 10",
    "2026-12-19",
    "TBD",
    "TBD",
    "Campus of No. 7",
    "TBD",
    slot(["cfp"], ly("Texas A&M", "TA&M", 11, 1), "No. 7"),
    slot(["cfp"], ly("Miami", "MIA", 10, 2), "No. 10"),
  ),
  bowl(
    "cfp-fr-6-11",
    "CFP First Round · 6 vs 11",
    "2026-12-19",
    "TBD",
    "TBD",
    "Campus of No. 6",
    "TBD",
    slot(["cfp"], ly("Ole Miss", "MISS", 11, 1), "No. 6"),
    slot(["cfp"], ly("Tulane", "TULN", 11, 2), "No. 11"),
  ),
  bowl(
    "cfp-fr-5-12",
    "CFP First Round · 5 vs 12",
    "2026-12-19",
    "TBD",
    "TBD",
    "Campus of No. 5",
    "TBD",
    slot(["cfp"], ly("Oregon", "ORE", 11, 1), "No. 5"),
    slot(["cfp"], ly("James Madison", "JMU", 12, 1), "No. 12"),
  ),
  bowl(
    "fiesta",
    "Fiesta Bowl",
    "2026-12-30",
    "7:30 PM",
    "TNT",
    "State Farm Stadium",
    "Glendale, AZ",
    slot(["cfp"], ly("Ole Miss", "MISS", 11, 1)),
    slot(["cfp"], ly("Miami", "MIA", 10, 2)),
  ),
  bowl(
    "cotton",
    "Cotton Bowl",
    "2027-01-01",
    "TBD",
    "TBD",
    "AT&T Stadium",
    "Arlington, TX",
    slot(["cfp"], ly("Ohio State", "OSU", 12, 1)),
    slot(["cfp"], ly("Miami", "MIA", 10, 2)),
  ),
  bowl(
    "peach",
    "Peach Bowl",
    "2027-01-01",
    "TBD",
    "TBD",
    "Mercedes-Benz Stadium",
    "Atlanta, GA",
    slot(["cfp"], ly("Indiana", "IU", 13, 0)),
    slot(["cfp"], ly("Oregon", "ORE", 11, 1)),
  ),
  bowl(
    "rose",
    "Rose Bowl",
    "2027-01-01",
    "TBD",
    "TBD",
    "Rose Bowl",
    "Pasadena, CA",
    slot(["cfp"], ly("Indiana", "IU", 13, 0)),
    slot(["cfp"], ly("Alabama", "ALA", 10, 3)),
  ),
  bowl(
    "orange",
    "Orange Bowl",
    "2027-01-14",
    "7:30 PM",
    "TNT",
    "Hard Rock Stadium",
    "Miami Gardens, FL",
    slot(["cfp"], ly("Texas Tech", "TTU", 12, 1)),
    slot(["cfp"], ly("Oregon", "ORE", 11, 1)),
  ),
  bowl(
    "sugar",
    "Sugar Bowl",
    "2027-01-15",
    "7:30 PM",
    "ABC",
    "Caesars Superdome",
    "New Orleans, LA",
    slot(["cfp"], ly("Georgia", "UGA", 12, 1)),
    slot(["cfp"], ly("Ole Miss", "MISS", 11, 1)),
  ),
  bowl(
    "cfp-championship",
    "CFP National Championship",
    "2027-01-25",
    "7:30 PM",
    "ABC",
    "Allegiant Stadium",
    "Las Vegas, NV",
    slot(["cfp"], ly("Indiana", "IU", 13, 0)),
    slot(["cfp"], ly("Miami", "MIA", 10, 2)),
  ),
];

/** Official 2026-27 non-CFP FBS bowls, in kickoff order. */
export const BOWL_GAMES: BowlGame[] = [
  bowl(
    "salute",
    "Salute to Veterans Bowl",
    "2026-12-15",
    "5:30 PM",
    "ESPN",
    "Cramton Bowl",
    "Montgomery, AL",
    slot(["mac"], ly("Jacksonville State", "JXST", 8, 5)),
    slot(["sunbelt"], ly("Troy", "TROY", 8, 5)),
  ),
  bowl(
    "frisco-classic",
    "Frisco Football Classic",
    "2026-12-15",
    "9:00 PM",
    "ESPN",
    "Ford Center at The Star",
    "Frisco, TX",
    slot(["sunbelt"], ly("Arkansas State", "ARST", 6, 6)),
    slot(["cusa"], ly("Missouri State", "MOST", 7, 5)),
    "Xbox Bowl",
  ),
  bowl(
    "san-juan",
    "San Juan Bowl",
    "2026-12-16",
    "7:30 PM",
    "CBSSN",
    "Hiram Bithorn Stadium",
    "San Juan, PR",
    slot(["sunbelt"]),
    slot(["acc"]),
  ),
  bowl(
    "boca",
    "Boca Raton Bowl",
    "2026-12-18",
    "11:00 AM",
    "ESPN",
    "Flagler Credit Union Stadium",
    "Boca Raton, FL",
    slot(["american", "sunbelt", "cusa", "mac"], ly("Louisville", "LOU", 8, 4)),
    slot(["american", "sunbelt", "cusa", "mac"], ly("Toledo", "TOL", 8, 4)),
  ),
  bowl(
    "gasparilla",
    "Gasparilla Bowl",
    "2026-12-18",
    "2:30 PM",
    "ESPN",
    "Raymond James Stadium",
    "Tampa, FL",
    slot(["american", "acc", "sec"], ly("NC State", "NCSU", 7, 5)),
    slot(["american", "acc", "sec"], ly("Memphis", "MEM", 8, 4)),
  ),
  bowl(
    "myrtle-beach",
    "Myrtle Beach Bowl",
    "2026-12-21",
    "11:00 AM",
    "ESPN",
    "Brooks Stadium",
    "Conway, SC",
    slot(["american", "mac", "sunbelt"], ly("Western Michigan", "WMU", 9, 4)),
    slot(["american", "mac", "sunbelt"], ly("Kennesaw State", "KENN", 10, 3)),
  ),
  bowl(
    "potato",
    "Famous Idaho Potato Bowl",
    "2026-12-21",
    "2:30 PM",
    "ESPN",
    "Albertsons Stadium",
    "Boise, ID",
    slot(["mac"], ly("Washington State", "WSU", 6, 6)),
    slot(["mw"], ly("Utah State", "USU", 6, 6)),
  ),
  bowl(
    "puerto-rico",
    "Puerto Rico Bowl",
    "2026-12-22",
    "1:30 PM",
    "ESPN",
    "Juan Ramón Loubriel Stadium",
    "Bayamón, PR",
    slot(["mac"]),
    slot(["g6"]),
  ),
  bowl(
    "cure",
    "Cure Bowl",
    "2026-12-22",
    "5:00 PM",
    "ESPN",
    "Acrisure Bounce House",
    "Orlando, FL",
    slot(["american", "cusa", "mac", "mw", "sunbelt"], ly("Old Dominion", "ODU", 9, 3)),
    slot(["american", "cusa", "mac", "mw", "sunbelt"], ly("South Florida", "USF", 9, 3)),
  ),
  bowl(
    "independence",
    "Independence Bowl",
    "2026-12-22",
    "8:30 PM",
    "ESPN",
    "Independence Stadium",
    "Shreveport, LA",
    slot(["big12"], ly("Louisiana Tech", "LT", 7, 5)),
    slot(["pac12-legacy", "american"], ly("Coastal Carolina", "CCU", 6, 6)),
  ),
  bowl(
    "new-orleans",
    "New Orleans Bowl",
    "2026-12-23",
    "2:00 PM",
    "ESPN",
    "Caesars Superdome",
    "New Orleans, LA",
    slot(["cusa"], ly("Western Kentucky", "WKU", 8, 4)),
    slot(["sunbelt"], ly("Southern Miss", "USM", 7, 5)),
  ),
  bowl(
    "armed-forces",
    "Armed Forces Bowl",
    "2026-12-23",
    "5:30 PM",
    "ESPN",
    "Amon G. Carter Stadium",
    "Fort Worth, TX",
    slot(["american"], ly("Texas State", "TXST", 6, 6)),
    slot(["cusa"], ly("Rice", "RICE", 5, 7)),
  ),
  bowl(
    "poinsettia",
    "Poinsettia Bowl",
    "2026-12-23",
    "7:30 PM",
    "CW",
    "Snapdragon Stadium",
    "San Diego, CA",
    slot(["pac12"]),
    slot(["pac12-legacy"]),
  ),
  bowl(
    "frisco",
    "Frisco Bowl",
    "2026-12-23",
    "9:00 PM",
    "ESPN",
    "Ford Center at The Star",
    "Frisco, TX",
    slot(["american", "cusa", "mac", "mw", "sunbelt"], ly("Ohio", "OHIO", 8, 4)),
    slot(["american", "cusa", "mac", "mw", "sunbelt"], ly("UNLV", "UNLV", 10, 3)),
  ),
  bowl(
    "new-mexico",
    "New Mexico Bowl",
    "2026-12-24",
    "2:30 PM",
    "ESPN",
    "University Stadium",
    "Albuquerque, NM",
    slot(["mw"], ly("North Texas", "UNT", 11, 2)),
    slot(["cusa", "american", "sunbelt", "mac"], ly("San Diego State", "SDSU", 9, 3)),
  ),
  bowl(
    "hawaii",
    "Hawai'i Bowl",
    "2026-12-24",
    "7:00 PM",
    "ESPN",
    "Clarence T. C. Ching Athletics Complex",
    "Honolulu, HI",
    slot(["mw"], ly("Hawai'i", "HAW", 8, 4)),
    slot(["cusa"], ly("California", "CAL", 7, 5)),
  ),
  bowl(
    "pinstripe",
    "Pinstripe Bowl",
    "2026-12-26",
    "12:00 PM",
    "ABC",
    "Yankee Stadium",
    "Bronx, NY",
    slot(["acc"], ly("Clemson", "CLEM", 7, 5)),
    slot(["bigten"], ly("Penn State", "PSU", 6, 6)),
  ),
  bowl(
    "fenway",
    "Fenway Bowl",
    "2026-12-26",
    "2:00 PM",
    "ESPN",
    "Fenway Park",
    "Boston, MA",
    slot(["acc"], ly("Army", "ARMY", 6, 6)),
    slot(["american"], ly("UConn", "CONN", 9, 3)),
  ),
  bowl(
    "dukes-mayo",
    "Duke's Mayo Bowl",
    "2026-12-26",
    "3:30 PM",
    "ABC",
    "Bank of America Stadium",
    "Charlotte, NC",
    slot(["acc"], ly("Wake Forest", "WAKE", 8, 4)),
    slot(["sec", "bigten"], ly("Mississippi State", "MSST", 5, 7)),
  ),
  bowl(
    "68-ventures",
    "68 Ventures Bowl",
    "2026-12-26",
    "5:30 PM",
    "ESPN",
    "Hancock Whitney Stadium",
    "Mobile, AL",
    slot(["cusa", "mac", "sunbelt"], ly("Delaware", "DEL", 6, 6)),
    slot(["cusa", "mac", "sunbelt"], ly("Louisiana", "UL", 6, 6)),
  ),
  bowl(
    "cactus",
    "Cactus Bowl",
    "2026-12-26",
    "7:30 PM",
    "ABC",
    "Mountain America Stadium",
    "Tempe, AZ",
    slot(["big12"], ly("New Mexico", "UNM", 9, 3)),
    slot(["bigten"], ly("Minnesota", "MINN", 7, 5)),
    "Rate Bowl",
  ),
  bowl(
    "military",
    "Military Bowl",
    "2026-12-28",
    "2:00 PM",
    "ESPN",
    "Navy-Marine Corps Memorial Stadium",
    "Annapolis, MD",
    slot(["acc"], ly("Pittsburgh", "PITT", 8, 4)),
    slot(["american"], ly("East Carolina", "ECU", 8, 4)),
  ),
  bowl(
    "holiday",
    "Holiday Bowl",
    "2026-12-28",
    "5:00 PM",
    "CW",
    "Snapdragon Stadium",
    "San Diego, CA",
    slot(["acc"], ly("SMU", "SMU", 8, 4)),
    slot(["pac12-legacy"], ly("Arizona", "ARIZ", 9, 3)),
  ),
  bowl(
    "birmingham",
    "Birmingham Bowl",
    "2026-12-29",
    "2:00 PM",
    "ESPN",
    "Protective Stadium",
    "Birmingham, AL",
    slot(["acc", "sec", "american"], ly("Georgia Southern", "GASO", 6, 6)),
    slot(["acc", "sec", "american"], ly("App State", "APP", 5, 7)),
  ),
  bowl(
    "pop-tarts",
    "Pop-Tarts Bowl",
    "2026-12-29",
    "5:30 PM",
    "ESPN",
    "Camping World Stadium",
    "Orlando, FL",
    slot(["acc"], ly("Georgia Tech", "GT", 9, 3)),
    slot(["big12"], ly("BYU", "BYU", 11, 2)),
  ),
  bowl(
    "alamo",
    "Alamo Bowl",
    "2026-12-29",
    "9:00 PM",
    "ESPN",
    "Alamodome",
    "San Antonio, TX",
    slot(["big12"], ly("TCU", "TCU", 8, 4)),
    slot(["pac12-legacy"], ly("USC", "USC", 9, 3)),
  ),
  bowl(
    "gator",
    "Gator Bowl",
    "2026-12-30",
    "11:30 AM",
    "ESPN",
    "EverBank Stadium",
    "Jacksonville, FL",
    slot(["acc"], ly("Virginia", "UVA", 10, 3)),
    slot(["sec"], ly("Missouri", "MIZ", 8, 4)),
  ),
  bowl(
    "music-city",
    "Music City Bowl",
    "2026-12-30",
    "3:00 PM",
    "ESPN",
    "Nissan Stadium",
    "Nashville, TN",
    slot(["bigten"], ly("Illinois", "ILL", 8, 4)),
    slot(["sec"], ly("Tennessee", "TENN", 8, 4)),
  ),
  bowl(
    "reliaquest",
    "ReliaQuest Bowl",
    "2026-12-31",
    "12:00 PM",
    "ESPN",
    "Raymond James Stadium",
    "Tampa, FL",
    slot(["bigten"], ly("Iowa", "IOWA", 8, 4)),
    slot(["sec"], ly("Vanderbilt", "VAN", 10, 2)),
  ),
  bowl(
    "sun",
    "Sun Bowl",
    "2026-12-31",
    "2:00 PM",
    "CBS",
    "Sun Bowl",
    "El Paso, TX",
    slot(["acc"], ly("Duke", "DUKE", 8, 5)),
    slot(["pac12-legacy"], ly("Arizona State", "ASU", 8, 4)),
  ),
  bowl(
    "las-vegas",
    "Las Vegas Bowl",
    "2026-12-31",
    "3:45 PM",
    "ESPN",
    "Allegiant Stadium",
    "Paradise, NV",
    slot(["bigten"], ly("Nebraska", "NEB", 7, 5)),
    slot(["pac12-legacy"], ly("Utah", "UTAH", 10, 2)),
  ),
  bowl(
    "texas",
    "Texas Bowl",
    "2026-12-31",
    "7:30 PM",
    "ESPN",
    "NRG Stadium",
    "Houston, TX",
    slot(["big12"], ly("Houston", "HOU", 9, 3)),
    slot(["sec"], ly("LSU", "LSU", 7, 5)),
  ),
  bowl(
    "citrus",
    "Citrus Bowl",
    "2027-01-02",
    "12:00 PM",
    "ABC",
    "Camping World Stadium",
    "Orlando, FL",
    slot(["bigten"], ly("Michigan", "MICH", 9, 3)),
    slot(["sec"], ly("Texas", "TEX", 9, 3)),
  ),
  bowl(
    "first-responder",
    "First Responder Bowl",
    "2027-01-02",
    "3:30 PM",
    "ABC",
    "Gerald J. Ford Stadium",
    "Dallas, TX",
    slot(["american", "acc", "big12"], ly("UTSA", "UTSA", 6, 6)),
    slot(["american", "acc", "big12"], ly("FIU", "FIU", 7, 5)),
  ),
  bowl(
    "arizona",
    "Arizona Bowl",
    "2027-01-02",
    "4:30 PM",
    "CW",
    "Casino Del Sol Stadium",
    "Tucson, AZ",
    slot(["mw"], ly("Fresno State", "FRES", 8, 4)),
    slot(["mac"], ly("Miami (OH)", "M-OH", 7, 6)),
  ),
  bowl(
    "liberty",
    "Liberty Bowl",
    "2027-01-02",
    "7:30 PM",
    "ABC",
    "Simmons Bank Liberty Stadium",
    "Memphis, TN",
    slot(["big12"], ly("Cincinnati", "CIN", 7, 5)),
    slot(["sec"], ly("Navy", "NAVY", 10, 2)),
  ),
];

export const ALL_BOWL_GAMES: BowlGame[] = [...PLAYOFF_GAMES, ...BOWL_GAMES];

export const BOWL_BY_ID = new Map(ALL_BOWL_GAMES.map((game) => [game.id, game]));

export function isPac12Legacy(team: Team): boolean {
  return PAC12_LEGACY_IDS.has(team.id);
}

export function teamBowlAffiliation(team: Team): BowlAffiliation {
  if (isPac12Legacy(team)) return "pac12-legacy";
  const short = shortConferenceName(team.conference);
  if (short === "ACC") return "acc";
  if (short === "Big 10") return "bigten";
  if (short === "Big 12") return "big12";
  if (short === "SEC") return "sec";
  if (short === "AAC") return "american";
  if (short === "CUSA") return "cusa";
  if (short === "MAC") return "mac";
  if (short === "MW") return "mw";
  if (short === "P12") return "pac12";
  if (short === "SBC") return "sunbelt";
  return "independent";
}

export function teamMatchesAffiliation(team: Team, affiliation: BowlAffiliation): boolean {
  if (affiliation === "cfp") return true;
  if (affiliation === "g6") {
    return G6_AFFILIATIONS.includes(teamBowlAffiliation(team));
  }
  if (affiliation === "acc") {
    return teamBowlAffiliation(team) === "acc" || isNotreDame(team);
  }
  return teamBowlAffiliation(team) === affiliation;
}

export function teamMatchesSlot(team: Team, slotDef: BowlSlot): boolean {
  return slotDef.affiliations.some((affiliation) => teamMatchesAffiliation(team, affiliation));
}

export function affiliationLabel(affiliation: BowlAffiliation): string {
  return AFFILIATION_LABEL[affiliation];
}

export function slotTieInLabel(slotDef: BowlSlot | BowlAffiliation[]): string {
  if (Array.isArray(slotDef)) return slotDef.map(affiliationLabel).join(" / ");
  if (slotDef.label) return slotDef.label;
  return slotDef.affiliations.map(affiliationLabel).join(" / ");
}

/** Conference chips, in the order they appear on the Bowls tab. */
export const BOWL_TIE_IN_ORDER: BowlAffiliation[] = [
  "acc",
  "sec",
  "bigten",
  "big12",
  "american",
  "cusa",
  "mac",
  "mw",
  "sunbelt",
  "pac12",
  "pac12-legacy",
  "independent",
  "g6",
];

export function bowlTieInFilters(games: BowlGame[] = BOWL_GAMES): BowlAffiliation[] {
  const used = new Set<BowlAffiliation>();
  for (const game of games) {
    for (const item of game.slots) {
      for (const affiliation of item.affiliations) used.add(affiliation);
    }
  }
  return BOWL_TIE_IN_ORDER.filter((affiliation) => used.has(affiliation));
}

export function slotHasAffiliation(slotDef: BowlSlot, affiliation: BowlAffiliation): boolean {
  return slotDef.affiliations.includes(affiliation);
}

export function bowlHasAffiliation(game: BowlGame, affiliation: BowlAffiliation): boolean {
  return game.slots.some((item) => slotHasAffiliation(item, affiliation));
}

export function bowlsForTieIn(games: BowlGame[], affiliation: BowlAffiliation | null): BowlGame[] {
  if (!affiliation) return games;
  return games.filter((game) => bowlHasAffiliation(game, affiliation));
}

export function affiliationSlotCounts(
  picks: BowlPicks,
  affiliation: BowlAffiliation,
  games: BowlGame[] = BOWL_GAMES,
): { filled: number; total: number } {
  let filled = 0;
  let total = 0;
  for (const game of games) {
    const slots = picksForBowl(picks, game.id);
    for (const index of [0, 1] as const) {
      if (!slotHasAffiliation(game.slots[index], affiliation)) continue;
      total += 1;
      if (slots[index]) filled += 1;
    }
  }
  return { filled, total };
}

export function clearAllBowlPicks(): BowlPicks {
  return emptyBowlPicks();
}

export function clearAllBowlBoard(): BowlBoard {
  return emptyBowlBoard();
}

export function bowlEligible(record: { wins: number; losses: number }): boolean {
  return record.wins >= 6;
}

export function emptyBowlPicks(): BowlPicks {
  return {};
}

export function emptyBowlFlags(): BowlFlags {
  return {};
}

export function emptyBowlBoard(): BowlBoard {
  return { picks: emptyBowlPicks(), flags: emptyBowlFlags() };
}

export function flagsForBowl(flags: BowlFlags, bowlId: string): [BowlSlotFlags, BowlSlotFlags] {
  const slots = flags[bowlId];
  return [compactSlotFlags(slots?.[0]), compactSlotFlags(slots?.[1])];
}

export function slotFlags(flags: BowlFlags, bowlId: string, slot: 0 | 1): BowlSlotFlags {
  return flagsForBowl(flags, bowlId)[slot];
}

export function flaggedSlotCount(
  flags: BowlFlags,
  key: "locked" | "correct",
  games: BowlGame[] = BOWL_GAMES,
): number {
  let count = 0;
  for (const game of games) {
    const slots = flags[game.id];
    if (!slots) continue;
    if (slots[0]?.[key]) count += 1;
    if (slots[1]?.[key]) count += 1;
  }
  return count;
}

export function lockedBowlIdForTeam(
  picks: BowlPicks,
  flags: BowlFlags,
  teamId: string,
): string | null {
  for (const [bowlId, slots] of Object.entries(picks)) {
    for (const index of [0, 1] as const) {
      if (slots[index] === teamId && flags[bowlId]?.[index]?.locked) return bowlId;
    }
  }
  return null;
}

export function sanitizeBowlFlags(value: unknown, picks: BowlPicks = {}): BowlFlags {
  if (!value || typeof value !== "object") return {};
  const known = new Set(ALL_BOWL_GAMES.map((game) => game.id));
  const raw: BowlFlags = {};
  for (const [id, slots] of Object.entries(value as Record<string, unknown>)) {
    if (!known.has(id) || !Array.isArray(slots)) continue;
    raw[id] = [parseSlotFlags(slots[0]), parseSlotFlags(slots[1])];
  }
  return pruneBowlFlags(picks, raw);
}

export function toggleBowlLock(
  picks: BowlPicks,
  flags: BowlFlags,
  bowlId: string,
  slot: 0 | 1,
): BowlFlags {
  if (!picksForBowl(picks, bowlId)[slot]) return pruneBowlFlags(picks, flags);
  const current = flagsForBowl(flags, bowlId);
  current[slot] = { ...current[slot], locked: !current[slot].locked };
  return pruneBowlFlags(picks, { ...flags, [bowlId]: current });
}

export function toggleBowlCorrect(
  picks: BowlPicks,
  flags: BowlFlags,
  bowlId: string,
  slot: 0 | 1,
): BowlFlags {
  if (!picksForBowl(picks, bowlId)[slot]) return pruneBowlFlags(picks, flags);
  const current = flagsForBowl(flags, bowlId);
  current[slot] = { ...current[slot], correct: !current[slot].correct };
  return pruneBowlFlags(picks, { ...flags, [bowlId]: current });
}

export function placeBowlPick(
  picks: BowlPicks,
  flags: BowlFlags,
  bowlId: string,
  slotIndex: 0 | 1,
  teamId: string,
): BowlBoard {
  if (flags[bowlId]?.[slotIndex]?.locked) {
    return { picks, flags: pruneBowlFlags(picks, flags) };
  }
  if (picksForBowl(picks, bowlId)[slotIndex] === teamId) {
    return { picks, flags: pruneBowlFlags(picks, flags) };
  }
  if (lockedBowlIdForTeam(picks, flags, teamId)) {
    return { picks, flags: pruneBowlFlags(picks, flags) };
  }
  const nextPicks = assignBowlPick(picks, bowlId, slotIndex, teamId);
  const dest = flagsForBowl(flags, bowlId);
  dest[slotIndex] = {};
  return { picks: nextPicks, flags: pruneBowlFlags(nextPicks, { ...flags, [bowlId]: dest }) };
}

export function removeBowlPick(
  picks: BowlPicks,
  flags: BowlFlags,
  bowlId: string,
  slotIndex: 0 | 1,
): BowlBoard {
  if (flags[bowlId]?.[slotIndex]?.locked) {
    return { picks, flags: pruneBowlFlags(picks, flags) };
  }
  const nextPicks = clearBowlPick(picks, bowlId, slotIndex);
  return { picks: nextPicks, flags: pruneBowlFlags(nextPicks, flags) };
}

function compactSlotFlags(value?: BowlSlotFlags | null): BowlSlotFlags {
  return {
    ...(value?.locked ? { locked: true } : {}),
    ...(value?.correct ? { correct: true } : {}),
  };
}

function parseSlotFlags(value: unknown): BowlSlotFlags {
  if (!value || typeof value !== "object") return {};
  const row = value as { locked?: unknown; correct?: unknown };
  return compactSlotFlags({
    locked: row.locked === true,
    correct: row.correct === true,
  });
}

function pruneBowlFlags(picks: BowlPicks, flags: BowlFlags): BowlFlags {
  const next: BowlFlags = {};
  for (const game of ALL_BOWL_GAMES) {
    const teams = picksForBowl(picks, game.id);
    const current = flags[game.id];
    if (!current) continue;
    const left = teams[0] ? compactSlotFlags(current[0]) : {};
    const right = teams[1] ? compactSlotFlags(current[1]) : {};
    if (left.locked || left.correct || right.locked || right.correct) {
      next[game.id] = [left, right];
    }
  }
  return next;
}

export function sanitizeBowlPicks(value: unknown): BowlPicks {
  if (!value || typeof value !== "object") return {};
  const known = new Set(ALL_BOWL_GAMES.map((game) => game.id));
  const next: BowlPicks = {};
  for (const [id, slots] of Object.entries(value as Record<string, unknown>)) {
    if (!known.has(id) || !Array.isArray(slots)) continue;
    const left = typeof slots[0] === "string" && slots[0] ? slots[0] : null;
    const right = typeof slots[1] === "string" && slots[1] ? slots[1] : null;
    if (!left && !right) continue;
    next[id] = [left, right === left ? null : right];
  }
  const seen = new Set<string>();
  for (const game of ALL_BOWL_GAMES) {
    const slots = next[game.id];
    if (!slots) continue;
    for (const index of [0, 1] as const) {
      const teamId = slots[index];
      if (!teamId) continue;
      if (seen.has(teamId)) slots[index] = null;
      else seen.add(teamId);
    }
    if (!slots[0] && !slots[1]) delete next[game.id];
  }
  return next;
}

export function picksForBowl(picks: BowlPicks, bowlId: string): [string | null, string | null] {
  const slots = picks[bowlId];
  if (!slots) return [null, null];
  return [slots[0] ?? null, slots[1] ?? null];
}

export function assignedBowlId(picks: BowlPicks, teamId: string): string | null {
  for (const [bowlId, slots] of Object.entries(picks)) {
    if (slots[0] === teamId || slots[1] === teamId) return bowlId;
  }
  return null;
}

export function filledSlotCount(picks: BowlPicks, games: BowlGame[] = BOWL_GAMES): number {
  let count = 0;
  for (const game of games) {
    const slots = picksForBowl(picks, game.id);
    if (slots[0]) count += 1;
    if (slots[1]) count += 1;
  }
  return count;
}

export function assignBowlPick(
  picks: BowlPicks,
  bowlId: string,
  slotIndex: 0 | 1,
  teamId: string,
): BowlPicks {
  const next: BowlPicks = {};
  for (const [id, slots] of Object.entries(picks)) {
    next[id] = [slots[0] ?? null, slots[1] ?? null];
  }
  for (const slots of Object.values(next)) {
    if (slots[0] === teamId) slots[0] = null;
    if (slots[1] === teamId) slots[1] = null;
  }
  const current = next[bowlId] ?? [null, null];
  current[slotIndex] = teamId;
  next[bowlId] = current;
  return next;
}

export function clearBowlPick(picks: BowlPicks, bowlId: string, slotIndex: 0 | 1): BowlPicks {
  const current = picksForBowl(picks, bowlId);
  const nextSlots: [string | null, string | null] = [current[0], current[1]];
  nextSlots[slotIndex] = null;
  return { ...picks, [bowlId]: nextSlots };
}

export function matchLastYearTeam(entry: BowlLastYear, teams: Team[]): Team | null {
  const abbr = entry.abbr.toUpperCase();
  const byAbbr = teams.find((team) => team.abbreviation.toUpperCase() === abbr);
  if (byAbbr) return byAbbr;
  const needle = normalizeName(entry.name);
  return (
    teams.find((team) => {
      return (
        normalizeName(team.name) === needle ||
        normalizeName(team.shortName) === needle
      );
    }) ?? null
  );
}

export function bowlPickerTeams(
  teams: Team[],
  records: RecordMap,
  picks: BowlPicks,
  game: BowlGame,
  slotIndex: 0 | 1,
  showAll: boolean,
  query = "",
  flags: BowlFlags = {},
): BowlPickerRow[] {
  const slotDef = game.slots[slotIndex];
  const otherId = picksForBowl(picks, game.id)[slotIndex === 0 ? 1 : 0];
  const needle = query.trim().toLowerCase();
  const rows: BowlPickerRow[] = [];
  for (const team of teams) {
    if (team.id === otherId) continue;
    const record = records.get(team.id) ?? { wins: 0, losses: 0 };
    if (!bowlEligible(record)) continue;
    const tieIn = teamMatchesSlot(team, slotDef);
    if (!showAll && !tieIn) continue;
    if (needle && !teamSearchBlob(team).includes(needle)) continue;
    const assigned = assignedBowlId(picks, team.id);
    rows.push({
      team,
      record,
      tieIn,
      assignedBowlId: assigned,
      locked: assigned ? Boolean(lockedBowlIdForTeam(picks, flags, team.id)) : false,
    });
  }
  rows.sort((a, b) => {
    if (a.record.wins !== b.record.wins) return b.record.wins - a.record.wins;
    if (a.record.losses !== b.record.losses) return a.record.losses - b.record.losses;
    return a.team.shortName.localeCompare(b.team.shortName);
  });
  return rows;
}

export function formatBowlDate(date: string): string {
  const parts = parseDateParts(date);
  if (!parts) return date;
  return `${WEEKDAYS[parts.weekday]}, ${MONTHS[parts.month]} ${parts.day}`;
}

export function formatBowlWhen(game: BowlGame): string {
  const parts = parseDateParts(game.date);
  const day = parts
    ? `${WEEKDAYS_SHORT[parts.weekday]}, ${MONTHS_SHORT[parts.month]} ${parts.day}`
    : game.date;
  if (game.kickoffEt === "TBD") {
    return game.network === "TBD" ? `${day} · TBD` : `${day} · TBD · ${game.network}`;
  }
  return `${day} · ${game.kickoffEt} ET · ${game.network}`;
}

export function bowlsMatchingQuery(games: BowlGame[], query: string): BowlGame[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return games;
  return games.filter((game) => bowlSearchBlob(game).includes(needle));
}

function bowlSearchBlob(game: BowlGame): string {
  const playoff = game.slots.some((item) => item.affiliations.includes("cfp"));
  return [
    game.name,
    game.city,
    game.stadium,
    game.network,
    game.predecessor ?? "",
    playoff ? "cfp playoff first round quarterfinal semifinal championship" : "",
    ...game.slots.flatMap((item) => [
      ...item.affiliations.map(affiliationLabel),
      item.label ?? "",
    ]),
  ]
    .join(" ")
    .toLowerCase();
}

function teamSearchBlob(team: Team): string {
  return `${team.name} ${team.shortName} ${team.abbreviation} ${shortConferenceName(team.conference)} ${team.conference}`.toLowerCase();
}

function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function parseDateParts(date: string): { weekday: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const utc = new Date(Date.UTC(year, month, day, 12));
  if (Number.isNaN(utc.getTime())) return null;
  return { weekday: utc.getUTCDay(), month, day };
}
