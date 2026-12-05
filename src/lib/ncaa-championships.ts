import { NCAA_NATIONAL_DATA } from "./ncaa-national-data";
import { schoolByName, type NcaaSchool } from "./ncaa-schools";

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
  | { kind: "upcoming"; date: string };

export type NcaaTitleLeader = {
  school: NcaaSchool;
  name: string;
  titles: number;
};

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

export const NCAA_CURRENT_DECADE_ID = NCAA_DECADES[0]?.id ?? "2019";

const SPORT_BY_ID = new Map(NCAA_SPORTS.map((sport) => [sport.id, sport]));

export function sportById(id: string): NcaaSport | null {
  return SPORT_BY_ID.get(id) ?? null;
}

export function decadeById(id: string): NcaaDecade {
  return NCAA_DECADES.find((decade) => decade.id === id) ?? NCAA_DECADES[0];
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

export function compareAcademicYears(left: string, right: string): number {
  const start = (year: string) => Number(year.match(/^(\d{4})/)?.[1] ?? 0);
  return start(left) - start(right);
}

export function isFutureAcademicYear(year: string, now = new Date()): boolean {
  return compareAcademicYears(year, currentAcademicYear(now)) > 0;
}

export function titleCell(sportId: string, year: string): NcaaTitleCell {
  const upcoming = NCAA_NATIONAL_DATA.upcoming[sportId]?.[year];
  if (upcoming) return { kind: "upcoming", date: upcoming };
  const raw = NCAA_NATIONAL_DATA.titles[sportId]?.[year];
  if (!raw) return { kind: "empty" };
  const names = splitChampionNames(raw);
  return {
    kind: "champions",
    names,
    schools: names.map((name) => schoolByName(name)).filter((school): school is NcaaSchool => Boolean(school)),
  };
}

export function sportHasDataInDecade(sportId: string, decade: NcaaDecade): boolean {
  return decade.years.some((year) => titleCell(sportId, year).kind !== "empty");
}

export function sportsForDecade(
  decade: NcaaDecade,
  season: NcaaSeason | "all" = "all",
): NcaaSport[] {
  return NCAA_SPORTS.filter((sport) => {
    if (season !== "all" && sport.season !== season) return false;
    return sportHasDataInDecade(sport.id, decade);
  });
}

export function sportsBySeason(sports: readonly NcaaSport[]): { season: NcaaSeason; sports: NcaaSport[] }[] {
  return NCAA_SEASONS.map((season) => ({
    season: season.id,
    sports: sports.filter((sport) => sport.season === season.id),
  })).filter((group) => group.sports.length > 0);
}

function countTitles(
  years: Iterable<string> | null,
): Map<string, { name: string; school: NcaaSchool | null; titles: number }> {
  const counts = new Map<string, { name: string; school: NcaaSchool | null; titles: number }>();
  const yearSet = years ? new Set(years) : null;
  for (const byYear of Object.values(NCAA_NATIONAL_DATA.titles)) {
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

export function titleLeaders(decade?: NcaaDecade | null, limit = 12): NcaaTitleLeader[] {
  const counts = countTitles(decade ? decade.years : null);
  return [...counts.values()]
    .sort((left, right) => right.titles - left.titles || left.name.localeCompare(right.name))
    .slice(0, limit)
    .map((row) => ({
      name: row.name,
      titles: row.titles,
      school: row.school ?? {
        id: row.name,
        name: row.name,
        shortName: row.name,
        abbreviation: row.name.slice(0, 4).toUpperCase(),
        color: "1e293b",
        alternateColor: "c5a354",
        logo: null,
        aliases: [],
      },
    }));
}

export function schoolTitleCount(schoolId: string): number {
  const counts = countTitles(null);
  return counts.get(schoolId)?.titles ?? 0;
}

export type NcaaLatestItem = {
  sport: NcaaSport;
  year: string;
  cell: NcaaTitleCell;
};

export function latestChampions(now = new Date()): NcaaLatestItem[] {
  const current = currentAcademicYear(now);
  const items: NcaaLatestItem[] = [];
  for (const sport of NCAA_SPORTS) {
    const cell = titleCell(sport.id, current);
    if (cell.kind === "empty") continue;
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

export function totalTitles(): number {
  let total = 0;
  for (const byYear of Object.values(NCAA_NATIONAL_DATA.titles)) {
    for (const raw of Object.values(byYear)) {
      total += splitChampionNames(raw).length;
    }
  }
  return total;
}
