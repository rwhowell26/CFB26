import {
  NCAA_ACC_NEXT_POSTSEASON,
  NCAA_BIG12_NEXT_POSTSEASON,
  NCAA_BIGTEN_NEXT_POSTSEASON,
  NCAA_EGGBOWL_NEXT_POSTSEASON,
  NCAA_NEXT_POSTSEASON,
  NCAA_SEC_NEXT_POSTSEASON,
  fieldSlot,
  nextPostseasonDate,
  schoolsForField,
  type NcaaFieldOverrides,
} from "./ncaa-fields";
import { NCAA_ACC_DATA } from "./ncaa-acc-data";
import { NCAA_BIG12_DATA } from "./ncaa-big12-data";
import { NCAA_BIGTEN_DATA } from "./ncaa-bigten-data";
import { NCAA_EGGBOWL_DATA } from "./ncaa-eggbowl-data";
import { NCAA_NATIONAL_DATA, type NcaaNationalFile } from "./ncaa-national-data";
import { NCAA_SEC_DATA } from "./ncaa-sec-data";
import { schoolByName, type NcaaSchool } from "./ncaa-schools";

export type { NcaaFieldOverrides, NcaaFieldSlot } from "./ncaa-fields";
export {
  NCAA_ACC_NEXT_POSTSEASON,
  NCAA_BIG12_NEXT_POSTSEASON,
  NCAA_BIGTEN_NEXT_POSTSEASON,
  NCAA_EGGBOWL_NEXT_POSTSEASON,
  NCAA_NEXT_POSTSEASON,
  NCAA_SEC_NEXT_POSTSEASON,
  addFieldTeam,
  clearField,
  eliminateFieldTeam,
  emptyFieldSlot,
  fieldSlot,
  nextPostseasonDate,
  restoreFieldTeam,
  sanitizeFieldOverrides,
  setFieldDate,
} from "./ncaa-fields";

export type NcaaSeason = "fall" | "winter" | "spring";
export type NcaaPageId = "national" | "big3" | "acc" | "sec" | "big12" | "bigten" | "rivalries";

export type NcaaSport = {
  id: string;
  label: string;
  shortLabel: string;
  season: NcaaSeason;
};

export type NcaaDecade = {
  id: string;
  label: string;
  years: string[];
};

export type NcaaTitleCell =
  | { kind: "empty" }
  | { kind: "champions"; names: string[]; schools: NcaaSchool[] }
  | { kind: "upcoming"; date: string }
  | { kind: "field"; names: string[]; schools: NcaaSchool[]; date?: string };

export type NcaaTitleLeader = {
  school: NcaaSchool;
  name: string;
  titles: number;
  rank: number;
};

/** Per-sport year overrides. Empty string clears a spreadsheet champion. */
export type NcaaTitleOverrides = Record<string, Record<string, string>>;

export const EMPTY_TITLE_OVERRIDES: NcaaTitleOverrides = {};

export const NCAA_PAGES: { id: NcaaPageId; label: string }[] = [
  { id: "national", label: "National" },
  { id: "big3", label: "Big 3" },
  { id: "acc", label: "ACC" },
  { id: "sec", label: "SEC" },
  { id: "big12", label: "Big 12" },
  { id: "bigten", label: "Big Ten" },
  { id: "rivalries", label: "Rivalries" },
];

export const NCAA_SEASONS: { id: NcaaSeason; label: string }[] = [
  { id: "fall", label: "Fall" },
  { id: "winter", label: "Winter" },
  { id: "spring", label: "Spring" },
];

/** Spreadsheet sport rows, grouped by when the NCAA crowns a champion. */
export const NCAA_SPORTS: NcaaSport[] = [
  { id: "Football", label: "Football", shortLabel: "FB", season: "fall" },
  { id: "FCS Football", label: "FCS Football", shortLabel: "FCS", season: "fall" },
  { id: "Volleyball", label: "W Volleyball", shortLabel: "W VB", season: "fall" },
  { id: "M Soccer", label: "M Soccer", shortLabel: "M Soc", season: "fall" },
  { id: "W Soccer", label: "W Soccer", shortLabel: "W Soc", season: "fall" },
  { id: "M Cross Country", label: "M Cross Country", shortLabel: "M XC", season: "fall" },
  { id: "W Cross Country", label: "W Cross Country", shortLabel: "W XC", season: "fall" },
  { id: "Field Hockey", label: "Field Hockey", shortLabel: "FH", season: "fall" },
  { id: "M Water Polo", label: "M Water Polo", shortLabel: "M WP", season: "fall" },
  { id: "Basketball", label: "M Basketball", shortLabel: "M BB", season: "winter" },
  { id: "W Basketball", label: "W Basketball", shortLabel: "W BB", season: "winter" },
  { id: "M Hockey", label: "M Hockey", shortLabel: "M Hky", season: "winter" },
  { id: "W Hockey", label: "W Hockey", shortLabel: "W Hky", season: "winter" },
  { id: "M Indoor T&F", label: "M Indoor T&F", shortLabel: "M In", season: "winter" },
  { id: "W Indoor T&F", label: "W Indoor T&F", shortLabel: "W In", season: "winter" },
  { id: "M Wrestling", label: "M Wrestling", shortLabel: "M Wre", season: "winter" },
  { id: "W Wrestling", label: "W Wrestling", shortLabel: "W Wre", season: "winter" },
  { id: "M Swim and Dive", label: "M Swim & Dive", shortLabel: "M Sw", season: "winter" },
  { id: "W Swim and Dive", label: "W Swim & Dive", shortLabel: "W Sw", season: "winter" },
  { id: "W Gymnastics", label: "W Gymnastics", shortLabel: "W Gym", season: "winter" },
  { id: "M Gymnastics", label: "M Gymnastics", shortLabel: "M Gym", season: "winter" },
  { id: "Rifle", label: "Rifle", shortLabel: "Rifle", season: "winter" },
  { id: "Skiing", label: "Skiing", shortLabel: "Ski", season: "winter" },
  { id: "M Fencing", label: "M Fencing", shortLabel: "M Fen", season: "winter" },
  { id: "W Fencing", label: "W Fencing", shortLabel: "W Fen", season: "winter" },
  { id: "Bowling", label: "Bowling", shortLabel: "Bowl", season: "winter" },
  { id: "Baseball", label: "Baseball", shortLabel: "Base", season: "spring" },
  { id: "Softball", label: "Softball", shortLabel: "Soft", season: "spring" },
  { id: "M Outdoor T&F", label: "M Outdoor T&F", shortLabel: "M Out", season: "spring" },
  { id: "W Outdoor T&F", label: "W Outdoor T&F", shortLabel: "W Out", season: "spring" },
  { id: "M Golf", label: "M Golf", shortLabel: "M Glf", season: "spring" },
  { id: "W Golf", label: "W Golf", shortLabel: "W Glf", season: "spring" },
  { id: "M Tennis", label: "M Tennis", shortLabel: "M Ten", season: "spring" },
  { id: "W Tennis", label: "W Tennis", shortLabel: "W Ten", season: "spring" },
  { id: "M Lacrosse", label: "M Lacrosse", shortLabel: "M Lax", season: "spring" },
  { id: "W Lacrosse", label: "W Lacrosse", shortLabel: "W Lax", season: "spring" },
  { id: "M Volleyball", label: "M Volleyball", shortLabel: "M VB", season: "spring" },
  { id: "W Water Polo", label: "W Water Polo", shortLabel: "W WP", season: "spring" },
  { id: "Rowing", label: "Rowing", shortLabel: "Row", season: "spring" },
  { id: "Beach Volleyball", label: "Beach Volleyball", shortLabel: "Beach", season: "spring" },
];

/** Spreadsheet sport rows on the SEC conference board. */
export const NCAA_SEC_SPORTS: NcaaSport[] = [
  { id: "Football", label: "Football", shortLabel: "FB", season: "fall" },
  { id: "Basketball", label: "M Basketball", shortLabel: "M BB", season: "winter" },
  { id: "Baseball", label: "Baseball", shortLabel: "Base", season: "spring" },
  { id: "W Basketball", label: "W Basketball", shortLabel: "W BB", season: "winter" },
  { id: "Softball", label: "Softball", shortLabel: "Soft", season: "spring" },
  { id: "Volleyball", label: "W Volleyball", shortLabel: "W VB", season: "fall" },
  { id: "Soccer", label: "Soccer", shortLabel: "Soc", season: "fall" },
  { id: "M Golf", label: "M Golf", shortLabel: "M Glf", season: "spring" },
  { id: "W Golf", label: "W Golf", shortLabel: "W Glf", season: "spring" },
  { id: "Gymnastics", label: "Gymnastics", shortLabel: "Gym", season: "winter" },
  { id: "Indoor T&F", label: "M Indoor T&F", shortLabel: "M In", season: "winter" },
  { id: "W Indoor T&F", label: "W Indoor T&F", shortLabel: "W In", season: "winter" },
  { id: "Outdoor T&F", label: "M Outdoor T&F", shortLabel: "M Out", season: "spring" },
  { id: "W Outdoor T&F", label: "W Outdoor T&F", shortLabel: "W Out", season: "spring" },
  { id: "Swimming/Diving", label: "M Swim & Dive", shortLabel: "M Sw", season: "winter" },
  { id: "W Swimming/Diving", label: "W Swim & Dive", shortLabel: "W Sw", season: "winter" },
  { id: "M Tennis", label: "M Tennis", shortLabel: "M Ten", season: "spring" },
  { id: "W Tennis", label: "W Tennis", shortLabel: "W Ten", season: "spring" },
  { id: "Cross Country", label: "M Cross Country", shortLabel: "M XC", season: "fall" },
  { id: "W Cross Country", label: "W Cross Country", shortLabel: "W XC", season: "fall" },
  { id: "Equestrian", label: "Equestrian", shortLabel: "Eq", season: "winter" },
];

/** Spreadsheet sport rows on the ACC conference board. */
export const NCAA_ACC_SPORTS: NcaaSport[] = [
  { id: "Football", label: "Football", shortLabel: "FB", season: "fall" },
  { id: "Basketball", label: "M Basketball", shortLabel: "M BB", season: "winter" },
  { id: "Baseball", label: "Baseball", shortLabel: "Base", season: "spring" },
  { id: "W Basketball", label: "W Basketball", shortLabel: "W BB", season: "winter" },
  { id: "Softball", label: "Softball", shortLabel: "Soft", season: "spring" },
  { id: "Volleyball", label: "W Volleyball", shortLabel: "W VB", season: "fall" },
  { id: "M Soccer", label: "M Soccer", shortLabel: "M Soc", season: "fall" },
  { id: "W Soccer", label: "W Soccer", shortLabel: "W Soc", season: "fall" },
  { id: "M Lacrosse", label: "M Lacrosse", shortLabel: "M Lax", season: "spring" },
  { id: "W Lacrosse", label: "W Lacrosse", shortLabel: "W Lax", season: "spring" },
  { id: "M Swimming/Diving", label: "M Swim & Dive", shortLabel: "M Sw", season: "winter" },
  { id: "W Swimming/Diving", label: "W Swim & Dive", shortLabel: "W Sw", season: "winter" },
  { id: "M Tennis", label: "M Tennis", shortLabel: "M Ten", season: "spring" },
  { id: "W Tennis", label: "W Tennis", shortLabel: "W Ten", season: "spring" },
  { id: "M Cross Country", label: "M Cross Country", shortLabel: "M XC", season: "fall" },
  { id: "W Cross Country", label: "W Cross Country", shortLabel: "W XC", season: "fall" },
  { id: "M Fencing", label: "M Fencing", shortLabel: "M Fen", season: "winter" },
  { id: "W Fencing", label: "W Fencing", shortLabel: "W Fen", season: "winter" },
  { id: "Field Hockey", label: "Field Hockey", shortLabel: "FH", season: "fall" },
  { id: "M Golf", label: "M Golf", shortLabel: "M Glf", season: "spring" },
  { id: "W Golf", label: "W Golf", shortLabel: "W Glf", season: "spring" },
  { id: "W Gymnastics", label: "W Gymnastics", shortLabel: "W Gym", season: "winter" },
  { id: "M Indoor T&F", label: "M Indoor T&F", shortLabel: "M In", season: "winter" },
  { id: "W Indoor T&F", label: "W Indoor T&F", shortLabel: "W In", season: "winter" },
  { id: "M Outdoor T&F", label: "M Outdoor T&F", shortLabel: "M Out", season: "spring" },
  { id: "W Outdoor T&F", label: "W Outdoor T&F", shortLabel: "W Out", season: "spring" },
  { id: "Rowing", label: "Rowing", shortLabel: "Row", season: "spring" },
  { id: "Wrestling", label: "Wrestling", shortLabel: "Wre", season: "winter" },
];

/** Spreadsheet sport rows on the Big 12 conference board. */
export const NCAA_BIG12_SPORTS: NcaaSport[] = [
  { id: "Football", label: "Football", shortLabel: "FB", season: "fall" },
  { id: "Basketball", label: "M Basketball", shortLabel: "M BB", season: "winter" },
  { id: "Baseball", label: "Baseball", shortLabel: "Base", season: "spring" },
  { id: "W Basketball", label: "W Basketball", shortLabel: "W BB", season: "winter" },
  { id: "Softball", label: "Softball", shortLabel: "Soft", season: "spring" },
  { id: "Volleyball", label: "W Volleyball", shortLabel: "W VB", season: "fall" },
  { id: "Soccer", label: "Soccer", shortLabel: "Soc", season: "fall" },
  { id: "M Golf", label: "M Golf", shortLabel: "M Glf", season: "spring" },
  { id: "W Golf", label: "W Golf", shortLabel: "W Glf", season: "spring" },
  { id: "Gymnastics", label: "Gymnastics", shortLabel: "Gym", season: "winter" },
  { id: "Indoor T&F", label: "M Indoor T&F", shortLabel: "M In", season: "winter" },
  { id: "W Indoor T&F", label: "W Indoor T&F", shortLabel: "W In", season: "winter" },
  { id: "Outdoor T&F", label: "M Outdoor T&F", shortLabel: "M Out", season: "spring" },
  { id: "W Outdoor T&F", label: "W Outdoor T&F", shortLabel: "W Out", season: "spring" },
  { id: "Swimming/Diving", label: "M Swim & Dive", shortLabel: "M Sw", season: "winter" },
  { id: "W Swimming/Diving", label: "W Swim & Dive", shortLabel: "W Sw", season: "winter" },
  { id: "M Tennis", label: "M Tennis", shortLabel: "M Ten", season: "spring" },
  { id: "W Tennis", label: "W Tennis", shortLabel: "W Ten", season: "spring" },
  { id: "Cross Country", label: "M Cross Country", shortLabel: "M XC", season: "fall" },
  { id: "W Cross Country", label: "W Cross Country", shortLabel: "W XC", season: "fall" },
  { id: "Equestrian", label: "Equestrian", shortLabel: "Eq", season: "winter" },
  { id: "Wrestling", label: "Wrestling", shortLabel: "Wre", season: "winter" },
  { id: "Beach Volleyball", label: "Beach Volleyball", shortLabel: "Beach", season: "spring" },
  { id: "W Lacrosse", label: "W Lacrosse", shortLabel: "W Lax", season: "spring" },
  { id: "Rowing", label: "Rowing", shortLabel: "Row", season: "spring" },
];

/** Sport rows on the Big Ten conference board. */
export const NCAA_BIGTEN_SPORTS: NcaaSport[] = [
  { id: "Football", label: "Football", shortLabel: "FB", season: "fall" },
  { id: "Basketball", label: "M Basketball", shortLabel: "M BB", season: "winter" },
  { id: "Baseball", label: "Baseball", shortLabel: "Base", season: "spring" },
  { id: "W Basketball", label: "W Basketball", shortLabel: "W BB", season: "winter" },
  { id: "Softball", label: "Softball", shortLabel: "Soft", season: "spring" },
  { id: "Volleyball", label: "W Volleyball", shortLabel: "W VB", season: "fall" },
  { id: "Soccer", label: "W Soccer", shortLabel: "W Soc", season: "fall" },
  { id: "M Soccer", label: "M Soccer", shortLabel: "M Soc", season: "fall" },
  { id: "Field Hockey", label: "Field Hockey", shortLabel: "FH", season: "fall" },
  { id: "Cross Country", label: "M Cross Country", shortLabel: "M XC", season: "fall" },
  { id: "W Cross Country", label: "W Cross Country", shortLabel: "W XC", season: "fall" },
  { id: "M Hockey", label: "M Hockey", shortLabel: "M Hky", season: "winter" },
  { id: "Wrestling", label: "Wrestling", shortLabel: "Wre", season: "winter" },
  { id: "Gymnastics", label: "W Gymnastics", shortLabel: "W Gym", season: "winter" },
  { id: "M Gymnastics", label: "M Gymnastics", shortLabel: "M Gym", season: "winter" },
  { id: "Indoor T&F", label: "M Indoor T&F", shortLabel: "M In", season: "winter" },
  { id: "W Indoor T&F", label: "W Indoor T&F", shortLabel: "W In", season: "winter" },
  { id: "Swimming/Diving", label: "M Swim & Dive", shortLabel: "M Sw", season: "winter" },
  { id: "W Swimming/Diving", label: "W Swim & Dive", shortLabel: "W Sw", season: "winter" },
  { id: "M Golf", label: "M Golf", shortLabel: "M Glf", season: "spring" },
  { id: "W Golf", label: "W Golf", shortLabel: "W Glf", season: "spring" },
  { id: "M Tennis", label: "M Tennis", shortLabel: "M Ten", season: "spring" },
  { id: "W Tennis", label: "W Tennis", shortLabel: "W Ten", season: "spring" },
  { id: "M Lacrosse", label: "M Lacrosse", shortLabel: "M Lax", season: "spring" },
  { id: "W Lacrosse", label: "W Lacrosse", shortLabel: "W Lax", season: "spring" },
  { id: "Outdoor T&F", label: "M Outdoor T&F", shortLabel: "M Out", season: "spring" },
  { id: "W Outdoor T&F", label: "W Outdoor T&F", shortLabel: "W Out", season: "spring" },
  { id: "Rowing", label: "Rowing", shortLabel: "Row", season: "spring" },
];

/** Egg Bowl / rivalry sport rows, including Big 3 and Overall series tallies. */
export const NCAA_EGGBOWL_SPORTS: NcaaSport[] = [
  { id: "Football", label: "Football", shortLabel: "FB", season: "fall" },
  { id: "Basketball", label: "M Basketball", shortLabel: "M BB", season: "winter" },
  { id: "Baseball", label: "Baseball", shortLabel: "Base", season: "spring" },
  { id: "W Basketball", label: "W Basketball", shortLabel: "W BB", season: "winter" },
  { id: "Softball", label: "Softball", shortLabel: "Soft", season: "spring" },
  { id: "Volleyball", label: "W Volleyball", shortLabel: "W VB", season: "fall" },
  { id: "Soccer", label: "Soccer", shortLabel: "Soc", season: "fall" },
  { id: "M Tennis", label: "M Tennis", shortLabel: "M Ten", season: "spring" },
  { id: "W Tennis", label: "W Tennis", shortLabel: "W Ten", season: "spring" },
  { id: "Big 3", label: "Big 3", shortLabel: "Big 3", season: "fall" },
  { id: "Overall", label: "Overall", shortLabel: "All", season: "fall" },
];

export type NcaaBoardId = "national" | "acc" | "sec" | "big12" | "bigten" | "eggbowl";

export type NcaaBoardCopy = {
  headline: string;
  taglineLead: string;
  era: string;
  titlesNoun: string;
  chartAria: string;
  leadersAria: string;
  searchAria: string;
  latestAria: string;
  emptySchool: string;
  emptyBoard: string;
  yearHint: string;
  allTimeEyebrow: string;
  sportRanks: string;
};

export type NcaaBoard = {
  id: NcaaBoardId;
  data: NcaaNationalFile;
  sports: NcaaSport[];
  nextPostseason: Record<string, Record<string, string>>;
  decades: NcaaDecade[];
  chronoDecades: NcaaDecade[];
  years: string[];
  currentDecadeId: string;
  yearDecade: Map<string, NcaaDecade>;
  sportMap: Map<string, NcaaSport>;
  copy: NcaaBoardCopy;
  /** Conference boards pick champion(s) only; National keeps in-contention fields. */
  championOnly: boolean;
};

export type NcaaRivalry = {
  id: string;
  label: string;
  kicker: string;
  board: NcaaBoard;
};

function makeBoard(
  id: NcaaBoardId,
  data: NcaaNationalFile,
  sports: NcaaSport[],
  nextPostseason: Record<string, Record<string, string>>,
  copy: NcaaBoardCopy,
  championOnly = false,
): NcaaBoard {
  const decades: NcaaDecade[] = data.decades.map((decade) => ({
    id: decade.id,
    label: decade.label,
    years: [...decade.years],
  }));
  const chronoDecades = [...decades].reverse();
  const years = chronoDecades.flatMap((decade) => decade.years);
  const yearDecade = new Map<string, NcaaDecade>();
  for (const decade of decades) {
    for (const year of decade.years) yearDecade.set(year, decade);
  }
  return {
    id,
    data,
    sports,
    nextPostseason,
    decades,
    chronoDecades,
    years,
    currentDecadeId: decades[0]?.id ?? "",
    yearDecade,
    sportMap: new Map(sports.map((sport) => [sport.id, sport])),
    copy,
    championOnly,
  };
}

const YEAR_HINT =
  "Scroll year by year, or jump by decade. Click a sport for its all-time list, or a year to pick the champion.";
const FIELD_YEAR_HINT =
  "Scroll year by year, or jump by decade. Click a sport for its all-time list, or a year to add the field.";

export const NCAA_NATIONAL_BOARD: NcaaBoard = makeBoard(
  "national",
  NCAA_NATIONAL_DATA,
  NCAA_SPORTS,
  NCAA_NEXT_POSTSEASON,
  {
    headline: "Division I championships",
    taglineLead: "Team titles from Reed's National board",
    era: "1869 to now",
    titlesNoun: "National titles",
    chartAria: "National championships by year",
    leadersAria: "All-time title leaders",
    searchAria: "Search all-time champions",
    latestAria: "This academic year",
    emptySchool: "No national titles yet",
    emptyBoard: "This school has no national titles on the board.",
    yearHint: FIELD_YEAR_HINT,
    allTimeEyebrow: "National titles",
    sportRanks: "all-time ranks on the right.",
  },
);

export const NCAA_SEC_BOARD: NcaaBoard = makeBoard(
  "sec",
  NCAA_SEC_DATA,
  NCAA_SEC_SPORTS,
  NCAA_SEC_NEXT_POSTSEASON,
  {
    headline: "SEC championships",
    taglineLead: "Conference titles from Reed's SEC board",
    era: "1933 to now",
    titlesNoun: "SEC titles",
    chartAria: "SEC championships by year",
    leadersAria: "All-time SEC title leaders",
    searchAria: "Search all-time SEC champions",
    latestAria: "This academic year",
    emptySchool: "No SEC titles yet",
    emptyBoard: "This school has no SEC titles on the board.",
    yearHint: YEAR_HINT,
    allTimeEyebrow: "SEC titles",
    sportRanks: "all-time ranks on the right.",
  },
  true,
);

export const NCAA_ACC_BOARD: NcaaBoard = makeBoard(
  "acc",
  NCAA_ACC_DATA,
  NCAA_ACC_SPORTS,
  NCAA_ACC_NEXT_POSTSEASON,
  {
    headline: "ACC championships",
    taglineLead: "Conference titles from Reed's ACC board",
    era: "1953 to now",
    titlesNoun: "ACC titles",
    chartAria: "ACC championships by year",
    leadersAria: "All-time ACC title leaders",
    searchAria: "Search all-time ACC champions",
    latestAria: "This academic year",
    emptySchool: "No ACC titles yet",
    emptyBoard: "This school has no ACC titles on the board.",
    yearHint: YEAR_HINT,
    allTimeEyebrow: "ACC titles",
    sportRanks: "all-time ranks on the right.",
  },
  true,
);

export const NCAA_BIG12_BOARD: NcaaBoard = makeBoard(
  "big12",
  NCAA_BIG12_DATA,
  NCAA_BIG12_SPORTS,
  NCAA_BIG12_NEXT_POSTSEASON,
  {
    headline: "Big 12 championships",
    taglineLead: "Conference titles from the Big 12 board",
    era: "1996 to now",
    titlesNoun: "Big 12 titles",
    chartAria: "Big 12 championships by year",
    leadersAria: "All-time Big 12 title leaders",
    searchAria: "Search all-time Big 12 champions",
    latestAria: "This academic year",
    emptySchool: "No Big 12 titles yet",
    emptyBoard: "This school has no Big 12 titles on the board.",
    yearHint: YEAR_HINT,
    allTimeEyebrow: "Big 12 titles",
    sportRanks: "all-time ranks on the right.",
  },
  true,
);

export const NCAA_BIGTEN_BOARD: NcaaBoard = makeBoard(
  "bigten",
  NCAA_BIGTEN_DATA,
  NCAA_BIGTEN_SPORTS,
  NCAA_BIGTEN_NEXT_POSTSEASON,
  {
    headline: "Big Ten championships",
    taglineLead: "Conference titles from the Big Ten board",
    era: "1896 to now",
    titlesNoun: "Big Ten titles",
    chartAria: "Big Ten championships by year",
    leadersAria: "All-time Big Ten title leaders",
    searchAria: "Search all-time Big Ten champions",
    latestAria: "This academic year",
    emptySchool: "No Big Ten titles yet",
    emptyBoard: "This school has no Big Ten titles on the board.",
    yearHint: YEAR_HINT,
    allTimeEyebrow: "Big Ten titles",
    sportRanks: "all-time ranks on the right.",
  },
  true,
);

export const NCAA_EGGBOWL_BOARD: NcaaBoard = makeBoard(
  "eggbowl",
  NCAA_EGGBOWL_DATA,
  NCAA_EGGBOWL_SPORTS,
  NCAA_EGGBOWL_NEXT_POSTSEASON,
  {
    headline: "Egg Bowl",
    taglineLead: "Ole Miss · Mississippi State",
    era: "1892 to now",
    titlesNoun: "Series wins",
    chartAria: "Egg Bowl winners by year",
    leadersAria: "All-time Egg Bowl series leaders",
    searchAria: "Search Egg Bowl winners",
    latestAria: "This academic year",
    emptySchool: "No series wins yet",
    emptyBoard: "This school has no Egg Bowl wins on the board.",
    yearHint: FIELD_YEAR_HINT,
    allTimeEyebrow: "Egg Bowl",
    sportRanks: "all-time ranks on the right.",
  },
);

/** Add future series here; the Rivalries tab reads this list for its selector. */
export const NCAA_RIVALRIES: NcaaRivalry[] = [
  {
    id: "eggbowl",
    label: "Egg Bowl",
    kicker: "Ole Miss · Mississippi State",
    board: NCAA_EGGBOWL_BOARD,
  },
];

function resolveBoard(board?: NcaaBoard | null): NcaaBoard {
  return board ?? NCAA_NATIONAL_BOARD;
}

export const NCAA_DECADES: NcaaDecade[] = NCAA_NATIONAL_BOARD.decades.map((decade) => ({
  id: decade.id,
  label: decade.label,
  years: [...decade.years],
}));

/** Oldest decade first, so years read left-to-right as one timeline. */
export const NCAA_CHRONO_DECADES: NcaaDecade[] = [...NCAA_DECADES].reverse();

export const NCAA_YEARS: string[] = NCAA_CHRONO_DECADES.flatMap((decade) => decade.years);

export const NCAA_CURRENT_DECADE_ID = NCAA_DECADES[0]?.id ?? "2019";

const SPORT_IDS = new Set([
  ...NCAA_SPORTS.map((sport) => sport.id),
  ...NCAA_ACC_SPORTS.map((sport) => sport.id),
  ...NCAA_SEC_SPORTS.map((sport) => sport.id),
  ...NCAA_BIG12_SPORTS.map((sport) => sport.id),
  ...NCAA_BIGTEN_SPORTS.map((sport) => sport.id),
  ...NCAA_EGGBOWL_SPORTS.map((sport) => sport.id),
]);
const YEAR_RE = /^\d{4}-\d{2,4}$/;

export function sanitizeTitleOverrides(value: unknown): NcaaTitleOverrides {
  if (!value || typeof value !== "object") return EMPTY_TITLE_OVERRIDES;
  const next: NcaaTitleOverrides = {};
  for (const [sportId, byYear] of Object.entries(value as Record<string, unknown>)) {
    if (!SPORT_IDS.has(sportId) || !byYear || typeof byYear !== "object") continue;
    const years: Record<string, string> = {};
    for (const [year, raw] of Object.entries(byYear as Record<string, unknown>)) {
      if (!YEAR_RE.test(year) || typeof raw !== "string") continue;
      years[year] = raw.slice(0, 120);
    }
    if (Object.keys(years).length > 0) next[sportId] = years;
  }
  return Object.keys(next).length > 0 ? next : EMPTY_TITLE_OVERRIDES;
}

const SPORT_BY_ID = new Map(NCAA_SPORTS.map((sport) => [sport.id, sport]));

export function sportById(id: string, board?: NcaaBoard | null): NcaaSport | null {
  const source = resolveBoard(board);
  return source.sportMap.get(id) ?? SPORT_BY_ID.get(id) ?? null;
}

export function decadeById(id: string, board?: NcaaBoard | null): NcaaDecade {
  const source = resolveBoard(board);
  return source.decades.find((decade) => decade.id === id) ?? source.decades[0];
}

export function decadeForYear(year: string, board?: NcaaBoard | null): NcaaDecade {
  const source = resolveBoard(board);
  return source.yearDecade.get(year) ?? source.decades[0];
}

export function isDecadeStartYear(year: string, board?: NcaaBoard | null): boolean {
  const source = resolveBoard(board);
  return source.yearDecade.get(year)?.years[0] === year;
}

export function currentAcademicYear(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "numeric",
  }).formatToParts(now);
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  const start = month >= 8 ? year : year - 1;
  return `${start}-${String(start + 1).slice(-2)}`;
}

export function formatYearLabel(year: string): string {
  const match = year.match(/^(\d{4})-(\d{2,4})$/);
  if (!match) return year;
  const end = match[2].length === 4 ? match[2].slice(-2) : match[2];
  return `${match[1]}–${end}`;
}

export function splitChampionNames(value: string): string[] {
  return value
    .split("/")
    .map((part) => part.trim())
    .filter(Boolean);
}

/** True when this pick adds a champion rather than removing one. */
export function isAddingChampion(current: readonly string[], name: string): boolean {
  const trimmed = name.trim();
  if (!trimmed) return false;
  const needle = trimmed.toLowerCase();
  return !current.some((item) => item.toLowerCase() === needle);
}

/** Add or remove a co-champion. Conference cells can hold more than one school. */
export function toggleChampionNames(current: readonly string[], name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return current.join("/");
  const next = isAddingChampion(current, trimmed)
    ? [...current, trimmed]
    : current.filter((item) => item.toLowerCase() !== trimmed.toLowerCase());
  return next.join("/");
}

/**
 * Pack a field or split title so the square logo in each slot is as large as
 * possible. `aspect` is the cell's width / height (year cells are wider than tall).
 */
export function mosaicGrid(count: number, aspect = 1.7): { cols: number; rows: number } {
  const n = Math.max(1, count);
  let bestCols = 1;
  let bestRows = n;
  let bestSize = -1;
  let bestUnused = n;
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const size = Math.min(aspect / cols, 1 / rows);
    const unused = cols * rows - n;
    if (size > bestSize + 1e-9 || (Math.abs(size - bestSize) <= 1e-9 && unused < bestUnused)) {
      bestSize = size;
      bestCols = cols;
      bestRows = rows;
      bestUnused = unused;
    }
  }
  return { cols: bestCols, rows: bestRows };
}

export function compareAcademicYears(left: string, right: string): number {
  const start = (year: string) => Number(year.match(/^(\d{4})/)?.[1] ?? 0);
  return start(left) - start(right);
}

export function isFutureAcademicYear(year: string, now = new Date()): boolean {
  return compareAcademicYears(year, currentAcademicYear(now)) > 0;
}

export function baseChampionRaw(
  sportId: string,
  year: string,
  board?: NcaaBoard | null,
): string | undefined {
  return resolveBoard(board).data.titles[sportId]?.[year];
}

export function isTitleOverridden(
  overrides: NcaaTitleOverrides | null | undefined,
  sportId: string,
  year: string,
): boolean {
  return Boolean(overrides?.[sportId] && Object.prototype.hasOwnProperty.call(overrides[sportId], year));
}

export function applyTitleOverride(
  overrides: NcaaTitleOverrides,
  sportId: string,
  year: string,
  raw: string,
  board?: NcaaBoard | null,
): NcaaTitleOverrides {
  const base = resolveBoard(board).data.titles[sportId]?.[year] ?? "";
  const nextSport = { ...(overrides[sportId] ?? {}) };
  if (raw === base) delete nextSport[year];
  else nextSport[year] = raw;
  const next = { ...overrides };
  if (Object.keys(nextSport).length > 0) next[sportId] = nextSport;
  else delete next[sportId];
  return next;
}

export function clearTitleOverride(
  overrides: NcaaTitleOverrides,
  sportId: string,
  year: string,
): NcaaTitleOverrides {
  const nextSport = { ...(overrides[sportId] ?? {}) };
  delete nextSport[year];
  const next = { ...overrides };
  if (Object.keys(nextSport).length > 0) next[sportId] = nextSport;
  else delete next[sportId];
  return next;
}

export function resolvedChampionRaw(
  sportId: string,
  year: string,
  overrides?: NcaaTitleOverrides | null,
  board?: NcaaBoard | null,
): string | undefined {
  if (isTitleOverridden(overrides, sportId, year)) {
    const value = overrides?.[sportId]?.[year];
    return value ? value : undefined;
  }
  return resolveBoard(board).data.titles[sportId]?.[year];
}

export function resolvedTitles(
  overrides?: NcaaTitleOverrides | null,
  board?: NcaaBoard | null,
): Record<string, Record<string, string>> {
  const data = resolveBoard(board).data;
  if (!overrides || Object.keys(overrides).length === 0) return data.titles;
  const sports = new Set([...Object.keys(data.titles), ...Object.keys(overrides)]);
  const titles: Record<string, Record<string, string>> = {};
  for (const sport of sports) {
    const merged = { ...(data.titles[sport] ?? {}) };
    const over = overrides[sport];
    if (over) {
      for (const [year, value] of Object.entries(over)) {
        if (value) merged[year] = value;
        else delete merged[year];
      }
    }
    titles[sport] = merged;
  }
  return titles;
}

function placeholderSchool(name: string): NcaaSchool {
  return {
    id: name,
    name,
    shortName: name,
    abbreviation: name.slice(0, 4).toUpperCase(),
    color: "1e293b",
    alternateColor: "c5a354",
    logo: null,
    aliases: [],
  };
}

export function schoolsForNames(names: string[]): NcaaSchool[] {
  return names.map((name) => schoolByName(name) ?? placeholderSchool(name));
}

export function titleCell(
  sportId: string,
  year: string,
  overrides?: NcaaTitleOverrides | null,
  fields?: NcaaFieldOverrides | null,
  board?: NcaaBoard | null,
): NcaaTitleCell {
  const source = resolveBoard(board);
  const raw = resolvedChampionRaw(sportId, year, overrides, source);
  if (raw) {
    const names = splitChampionNames(raw);
    return { kind: "champions", names, schools: schoolsForNames(names) };
  }
  const date = nextPostseasonDate(sportId, year, fields, source.data.upcoming, source.nextPostseason);
  if (!source.championOnly) {
    const slot = fieldSlot(sportId, year, fields);
    if (slot.remaining.length > 0) {
      return {
        kind: "field",
        names: slot.remaining,
        schools: schoolsForField(slot.remaining),
        date,
      };
    }
  }
  if (date) return { kind: "upcoming", date };
  return { kind: "empty" };
}

export function sportHasDataInYears(
  sportId: string,
  years: readonly string[],
  overrides?: NcaaTitleOverrides | null,
  board?: NcaaBoard | null,
): boolean {
  return years.some((year) => titleCell(sportId, year, overrides, null, board).kind !== "empty");
}

export function sportHasDataInDecade(
  sportId: string,
  decade: NcaaDecade,
  overrides?: NcaaTitleOverrides | null,
  board?: NcaaBoard | null,
): boolean {
  return sportHasDataInYears(sportId, decade.years, overrides, board);
}

export function sportsForYears(
  years: readonly string[],
  season: NcaaSeason | "all" = "all",
  overrides?: NcaaTitleOverrides | null,
  board?: NcaaBoard | null,
): NcaaSport[] {
  const source = resolveBoard(board);
  return source.sports.filter((sport) => {
    if (season !== "all" && sport.season !== season) return false;
    return sportHasDataInYears(sport.id, years, overrides, source);
  });
}

export function sportsForDecade(
  decade: NcaaDecade,
  season: NcaaSeason | "all" = "all",
  overrides?: NcaaTitleOverrides | null,
  board?: NcaaBoard | null,
): NcaaSport[] {
  return sportsForYears(decade.years, season, overrides, board);
}

export function sportsBySeason(sports: readonly NcaaSport[]): { season: NcaaSeason; sports: NcaaSport[] }[] {
  return NCAA_SEASONS.map((season) => ({
    season: season.id,
    sports: sports.filter((sport) => sport.season === season.id),
  })).filter((group) => group.sports.length > 0);
}

function countTitles(
  years: Iterable<string> | null,
  overrides?: NcaaTitleOverrides | null,
  sportId?: string | null,
  board?: NcaaBoard | null,
): Map<string, { name: string; school: NcaaSchool | null; titles: number }> {
  const counts = new Map<string, { name: string; school: NcaaSchool | null; titles: number }>();
  const yearSet = years ? new Set(years) : null;
  const titles = resolvedTitles(overrides, board);
  const sports = sportId ? [[sportId, titles[sportId] ?? {}] as const] : Object.entries(titles);
  for (const [, byYear] of sports) {
    for (const [year, raw] of Object.entries(byYear)) {
      if (yearSet && !yearSet.has(year)) continue;
      for (const name of splitChampionNames(raw)) {
        const school = schoolByName(name);
        const key = school?.id ?? name;
        const current = counts.get(key);
        if (current) current.titles += 1;
        else counts.set(key, { name: school?.name ?? name, school, titles: 1 });
      }
    }
  }
  return counts;
}

function withRanks(
  rows: Omit<NcaaTitleLeader, "rank">[],
): NcaaTitleLeader[] {
  let rank = 1;
  return rows.map((row, index) => {
    if (index > 0 && row.titles !== rows[index - 1].titles) rank = index + 1;
    return { ...row, rank };
  });
}

export function titleLeaders(
  decade?: NcaaDecade | null,
  limit: number | null = 12,
  overrides?: NcaaTitleOverrides | null,
  sportId?: string | null,
  board?: NcaaBoard | null,
): NcaaTitleLeader[] {
  const counts = countTitles(decade ? decade.years : null, overrides, sportId, board);
  const rows = [...counts.values()]
    .sort((left, right) => right.titles - left.titles || left.name.localeCompare(right.name))
    .map((row) => ({
      name: row.name,
      titles: row.titles,
      school: row.school ?? placeholderSchool(row.name),
    }));
  const ranked = withRanks(rows);
  return limit == null ? ranked : ranked.slice(0, limit);
}

/** Schools still in this year's field for a sport (empty if a champion is already in). */
export function contentionSchools(
  sportId?: string | null,
  overrides?: NcaaTitleOverrides | null,
  fields?: NcaaFieldOverrides | null,
  now = new Date(),
  board?: NcaaBoard | null,
): NcaaSchool[] {
  if (!sportId) return [];
  const cell = titleCell(sportId, currentAcademicYear(now), overrides, fields, board);
  if (cell.kind !== "field") return [];
  return cell.schools;
}

/** Keep ranked title holders, then append in-contention schools that do not have a title yet. */
export function mergeContentionLeaders(
  leaders: NcaaTitleLeader[],
  contention: readonly NcaaSchool[],
): NcaaTitleLeader[] {
  if (contention.length === 0) return leaders;
  const have = new Set(leaders.map((row) => row.school.id));
  const extra: NcaaTitleLeader[] = [];
  for (const school of contention) {
    if (have.has(school.id)) continue;
    extra.push({ school, name: school.name, titles: 0, rank: 0 });
  }
  return extra.length ? [...leaders, ...extra] : leaders;
}

export function schoolTitleCount(
  schoolId: string,
  overrides?: NcaaTitleOverrides | null,
  sportId?: string | null,
  board?: NcaaBoard | null,
): number {
  return countTitles(null, overrides, sportId, board).get(schoolId)?.titles ?? 0;
}

export type NcaaSchoolSportTitles = {
  sport: NcaaSport;
  years: string[];
};

/** Every title for a school on this board, grouped by sport in board order, years newest first. */
export function schoolTitlesBySport(
  schoolId: string,
  overrides?: NcaaTitleOverrides | null,
  board?: NcaaBoard | null,
): NcaaSchoolSportTitles[] {
  const source = resolveBoard(board);
  const titles = resolvedTitles(overrides, source);
  const groups: NcaaSchoolSportTitles[] = [];
  for (const sport of source.sports) {
    const byYear = titles[sport.id];
    if (!byYear) continue;
    const years: string[] = [];
    for (const [year, raw] of Object.entries(byYear)) {
      for (const name of splitChampionNames(raw)) {
        const school = schoolByName(name);
        const key = school?.id ?? name;
        if (key === schoolId) years.push(year);
      }
    }
    if (years.length === 0) continue;
    years.sort((left, right) => compareAcademicYears(right, left));
    groups.push({ sport, years });
  }
  return groups;
}

export type NcaaLatestItem = {
  sport: NcaaSport;
  year: string;
  cell: NcaaTitleCell;
};

export function latestChampions(
  now = new Date(),
  overrides?: NcaaTitleOverrides | null,
  fields?: NcaaFieldOverrides | null,
  board?: NcaaBoard | null,
): NcaaLatestItem[] {
  const source = resolveBoard(board);
  const current = currentAcademicYear(now);
  const items: NcaaLatestItem[] = [];
  for (const sport of source.sports) {
    const cell = titleCell(sport.id, current, overrides, fields, source);
    if (cell.kind === "empty") continue;
    if (cell.kind === "upcoming") {
      const date = new Date(`${cell.date}T12:00:00`);
      const diff = (date.getTime() - now.getTime()) / 86_400_000;
      if (diff < -7 || diff > 60) continue;
    }
    items.push({ sport, year: current, cell });
  }
  return items;
}

export function formatUpcomingDate(iso: string): string {
  const date = new Date(`${iso}T12:00:00`);
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    month: "short",
    day: "numeric",
  }).format(date);
}

export function totalTitles(
  overrides?: NcaaTitleOverrides | null,
  sportId?: string | null,
  board?: NcaaBoard | null,
): number {
  let total = 0;
  const titles = resolvedTitles(overrides, board);
  const values = sportId ? [titles[sportId] ?? {}] : Object.values(titles);
  for (const byYear of values) {
    for (const raw of Object.values(byYear)) {
      total += splitChampionNames(raw).length;
    }
  }
  return total;
}

export function schoolCountWithTitles(
  overrides?: NcaaTitleOverrides | null,
  sportId?: string | null,
  board?: NcaaBoard | null,
): number {
  return countTitles(null, overrides, sportId, board).size;
}

export function sportsForView(
  years: readonly string[],
  season: NcaaSeason | "all" = "all",
  overrides?: NcaaTitleOverrides | null,
  options?: { everySport?: boolean; board?: NcaaBoard | null },
): NcaaSport[] {
  const source = resolveBoard(options?.board);
  if (options?.everySport) return [...source.sports];
  if (source.championOnly) {
    return season === "all"
      ? [...source.sports]
      : source.sports.filter((sport) => sport.season === season);
  }
  return sportsForYears(years, season, overrides, source);
}
