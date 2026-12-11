import {
  fieldSlot,
  nextPostseasonDate,
  schoolsForField,
  type NcaaFieldOverrides,
} from "./ncaa-fields";
import { NCAA_NATIONAL_DATA } from "./ncaa-national-data";
import { schoolByName, type NcaaSchool } from "./ncaa-schools";

export type { NcaaFieldOverrides, NcaaFieldSlot } from "./ncaa-fields";
export {
  NCAA_NEXT_POSTSEASON,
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
export type NcaaPageId = "national" | "big3" | "acc" | "sec" | "eggbowl";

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
  { id: "eggbowl", label: "Egg Bowl" },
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

export const NCAA_DECADES: NcaaDecade[] = NCAA_NATIONAL_DATA.decades.map((decade) => ({
  id: decade.id,
  label: decade.label,
  years: [...decade.years],
}));

/** Oldest decade first, so years read left-to-right as one timeline. */
export const NCAA_CHRONO_DECADES: NcaaDecade[] = [...NCAA_DECADES].reverse();

export const NCAA_YEARS: string[] = NCAA_CHRONO_DECADES.flatMap((decade) => decade.years);

export const NCAA_CURRENT_DECADE_ID = NCAA_DECADES[0]?.id ?? "2019";

const YEAR_TO_DECADE = new Map<string, NcaaDecade>();
for (const decade of NCAA_DECADES) {
  for (const year of decade.years) YEAR_TO_DECADE.set(year, decade);
}

const SPORT_IDS = new Set(NCAA_SPORTS.map((sport) => sport.id));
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

export function sportById(id: string): NcaaSport | null {
  return SPORT_BY_ID.get(id) ?? null;
}

export function decadeById(id: string): NcaaDecade {
  return NCAA_DECADES.find((decade) => decade.id === id) ?? NCAA_DECADES[0];
}

export function decadeForYear(year: string): NcaaDecade {
  return YEAR_TO_DECADE.get(year) ?? NCAA_DECADES[0];
}

export function isDecadeStartYear(year: string): boolean {
  return YEAR_TO_DECADE.get(year)?.years[0] === year;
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

export function baseChampionRaw(sportId: string, year: string): string | undefined {
  return NCAA_NATIONAL_DATA.titles[sportId]?.[year];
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
): NcaaTitleOverrides {
  const base = NCAA_NATIONAL_DATA.titles[sportId]?.[year] ?? "";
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
): string | undefined {
  if (isTitleOverridden(overrides, sportId, year)) {
    const value = overrides?.[sportId]?.[year];
    return value ? value : undefined;
  }
  return NCAA_NATIONAL_DATA.titles[sportId]?.[year];
}

export function resolvedTitles(
  overrides?: NcaaTitleOverrides | null,
): Record<string, Record<string, string>> {
  if (!overrides || Object.keys(overrides).length === 0) return NCAA_NATIONAL_DATA.titles;
  const sports = new Set([...Object.keys(NCAA_NATIONAL_DATA.titles), ...Object.keys(overrides)]);
  const titles: Record<string, Record<string, string>> = {};
  for (const sport of sports) {
    const merged = { ...(NCAA_NATIONAL_DATA.titles[sport] ?? {}) };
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
): NcaaTitleCell {
  const raw = resolvedChampionRaw(sportId, year, overrides);
  if (raw) {
    const names = splitChampionNames(raw);
    return { kind: "champions", names, schools: schoolsForNames(names) };
  }
  const date = nextPostseasonDate(sportId, year, fields);
  const slot = fieldSlot(sportId, year, fields);
  if (slot.remaining.length > 0) {
    return {
      kind: "field",
      names: slot.remaining,
      schools: schoolsForField(slot.remaining),
      date,
    };
  }
  if (date) return { kind: "upcoming", date };
  return { kind: "empty" };
}

export function sportHasDataInYears(
  sportId: string,
  years: readonly string[],
  overrides?: NcaaTitleOverrides | null,
): boolean {
  return years.some((year) => titleCell(sportId, year, overrides).kind !== "empty");
}

export function sportHasDataInDecade(
  sportId: string,
  decade: NcaaDecade,
  overrides?: NcaaTitleOverrides | null,
): boolean {
  return sportHasDataInYears(sportId, decade.years, overrides);
}

export function sportsForYears(
  years: readonly string[],
  season: NcaaSeason | "all" = "all",
  overrides?: NcaaTitleOverrides | null,
): NcaaSport[] {
  return NCAA_SPORTS.filter((sport) => {
    if (season !== "all" && sport.season !== season) return false;
    return sportHasDataInYears(sport.id, years, overrides);
  });
}

export function sportsForDecade(
  decade: NcaaDecade,
  season: NcaaSeason | "all" = "all",
  overrides?: NcaaTitleOverrides | null,
): NcaaSport[] {
  return sportsForYears(decade.years, season, overrides);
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
): Map<string, { name: string; school: NcaaSchool | null; titles: number }> {
  const counts = new Map<string, { name: string; school: NcaaSchool | null; titles: number }>();
  const yearSet = years ? new Set(years) : null;
  const titles = resolvedTitles(overrides);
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
): NcaaTitleLeader[] {
  const counts = countTitles(decade ? decade.years : null, overrides, sportId);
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
): NcaaSchool[] {
  if (!sportId) return [];
  const cell = titleCell(sportId, currentAcademicYear(now), overrides, fields);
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
): number {
  return countTitles(null, overrides, sportId).get(schoolId)?.titles ?? 0;
}

export type NcaaSchoolSportTitles = {
  sport: NcaaSport;
  years: string[];
};

/** Every national title for a school, grouped by sport in board order, years newest first. */
export function schoolTitlesBySport(
  schoolId: string,
  overrides?: NcaaTitleOverrides | null,
): NcaaSchoolSportTitles[] {
  const titles = resolvedTitles(overrides);
  const groups: NcaaSchoolSportTitles[] = [];
  for (const sport of NCAA_SPORTS) {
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
): NcaaLatestItem[] {
  const current = currentAcademicYear(now);
  const items: NcaaLatestItem[] = [];
  for (const sport of NCAA_SPORTS) {
    const cell = titleCell(sport.id, current, overrides, fields);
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
): number {
  let total = 0;
  const titles = resolvedTitles(overrides);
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
): number {
  return countTitles(null, overrides, sportId).size;
}

export function sportsForView(
  years: readonly string[],
  season: NcaaSeason | "all" = "all",
  overrides?: NcaaTitleOverrides | null,
  options?: { everySport?: boolean },
): NcaaSport[] {
  if (options?.everySport) return [...NCAA_SPORTS];
  return sportsForYears(years, season, overrides);
}
