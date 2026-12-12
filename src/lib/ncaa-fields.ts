import { NCAA_ACC_DATA } from "./ncaa-acc-data";
import { NCAA_BIG12_DATA } from "./ncaa-big12-data";
import { NCAA_BIGTEN_DATA } from "./ncaa-bigten-data";
import { NCAA_EGGBOWL_DATA } from "./ncaa-eggbowl-data";
import { NCAA_NATIONAL_DATA } from "./ncaa-national-data";
import { NCAA_SEC_DATA } from "./ncaa-sec-data";
import { schoolByName, type NcaaSchool } from "./ncaa-schools";

export type NcaaFieldSlot = {
  remaining: string[];
  eliminated: string[];
  nextDate: string;
};

export type NcaaFieldOverrides = Record<string, Record<string, NcaaFieldSlot>>;

export const EMPTY_FIELD_OVERRIDES: NcaaFieldOverrides = {};

const SPORT_IDS = new Set([
  ...Object.keys(NCAA_NATIONAL_DATA.titles),
  ...Object.keys(NCAA_NATIONAL_DATA.upcoming),
  ...Object.keys(NCAA_ACC_DATA.titles),
  ...Object.keys(NCAA_ACC_DATA.upcoming),
  ...Object.keys(NCAA_SEC_DATA.titles),
  ...Object.keys(NCAA_SEC_DATA.upcoming),
  ...Object.keys(NCAA_BIG12_DATA.titles),
  ...Object.keys(NCAA_BIG12_DATA.upcoming),
  ...Object.keys(NCAA_BIGTEN_DATA.titles),
  ...Object.keys(NCAA_BIGTEN_DATA.upcoming),
  ...Object.keys(NCAA_EGGBOWL_DATA.titles),
  ...Object.keys(NCAA_EGGBOWL_DATA.upcoming),
]);
const YEAR_RE = /^\d{4}-\d{2,4}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_FIELD = 128;
const MAX_NAME = 120;

/** Next D1 championship/postseason session, used when Reed has not set a date. */
export const NCAA_NEXT_POSTSEASON: Record<string, Record<string, string>> = {
  Football: { "2026-27": "2026-12-18" },
  "FCS Football": { "2026-27": "2027-01-11" },
  Volleyball: { "2026-27": "2026-12-17" },
  "M Soccer": { "2026-27": "2026-12-11" },
  "W Soccer": { "2026-27": "2026-12-04" },
  "M Cross Country": { "2026-27": "2026-11-21" },
  "W Cross Country": { "2026-27": "2026-11-21" },
  "Field Hockey": { "2026-27": "2026-11-20" },
  "M Water Polo": { "2026-27": "2026-12-05" },
  Basketball: { "2026-27": "2027-03-16" },
  "W Basketball": { "2026-27": "2027-03-19" },
  "M Hockey": { "2026-27": "2027-03-26" },
  "W Hockey": { "2026-27": "2027-03-19" },
  "M Indoor T&F": { "2026-27": "2027-03-12" },
  "W Indoor T&F": { "2026-27": "2027-03-12" },
  "M Wrestling": { "2026-27": "2027-03-18" },
  "W Wrestling": { "2026-27": "2027-03-05" },
  "M Swim and Dive": { "2026-27": "2027-03-24" },
  "W Swim and Dive": { "2026-27": "2027-03-17" },
  "W Gymnastics": { "2026-27": "2027-04-15" },
  "M Gymnastics": { "2026-27": "2027-04-16" },
  Rifle: { "2026-27": "2027-03-12" },
  Skiing: { "2026-27": "2027-03-10" },
  "M Fencing": { "2026-27": "2027-03-25" },
  "W Fencing": { "2026-27": "2027-03-25" },
  Bowling: { "2026-27": "2027-04-09" },
  Baseball: { "2026-27": "2027-06-04" },
  Softball: { "2026-27": "2027-05-21" },
  "M Outdoor T&F": { "2026-27": "2027-05-26" },
  "W Outdoor T&F": { "2026-27": "2027-05-26" },
  "M Golf": { "2026-27": "2027-05-28" },
  "W Golf": { "2026-27": "2027-05-21" },
  "M Tennis": { "2026-27": "2027-05-20" },
  "W Tennis": { "2026-27": "2027-05-20" },
  "M Lacrosse": { "2026-27": "2027-05-22" },
  "W Lacrosse": { "2026-27": "2027-05-28" },
  "M Volleyball": { "2026-27": "2027-05-06" },
  "W Water Polo": { "2026-27": "2027-05-07" },
  Rowing: { "2026-27": "2027-05-28" },
  "Beach Volleyball": { "2026-27": "2027-05-07" },
};

/** Next ACC championship session when Reed has not set a date. Fall 2026 titles are already decided. */
export const NCAA_ACC_NEXT_POSTSEASON: Record<string, Record<string, string>> = {
  Basketball: { "2026-27": "2027-03-13" },
  "W Basketball": { "2026-27": "2027-03-07" },
  Baseball: { "2026-27": "2027-05-23" },
  Softball: { "2026-27": "2027-05-09" },
  "M Lacrosse": { "2026-27": "2027-05-02" },
  "W Lacrosse": { "2026-27": "2027-05-02" },
  "M Swimming/Diving": { "2026-27": "2027-02-25" },
  "W Swimming/Diving": { "2026-27": "2027-02-25" },
  "M Tennis": { "2026-27": "2027-04-24" },
  "W Tennis": { "2026-27": "2027-04-24" },
  "M Fencing": { "2026-27": "2027-03-22" },
  "W Fencing": { "2026-27": "2027-03-22" },
  "M Golf": { "2026-27": "2027-04-25" },
  "W Golf": { "2026-27": "2027-04-18" },
  "W Gymnastics": { "2026-27": "2027-03-21" },
  "M Indoor T&F": { "2026-27": "2027-02-27" },
  "W Indoor T&F": { "2026-27": "2027-02-27" },
  "M Outdoor T&F": { "2026-27": "2027-05-15" },
  "W Outdoor T&F": { "2026-27": "2027-05-15" },
  Rowing: { "2026-27": "2027-05-16" },
  Wrestling: { "2026-27": "2027-03-08" },
};

/** Next SEC championship session when Reed has not set a date. Fall 2026 titles are already decided. */
export const NCAA_SEC_NEXT_POSTSEASON: Record<string, Record<string, string>> = {
  Basketball: { "2026-27": "2027-03-14" },
  "W Basketball": { "2026-27": "2027-03-07" },
  Gymnastics: { "2026-27": "2027-03-20" },
  "Indoor T&F": { "2026-27": "2027-02-27" },
  "W Indoor T&F": { "2026-27": "2027-02-27" },
  "Swimming/Diving": { "2026-27": "2027-02-20" },
  "W Swimming/Diving": { "2026-27": "2027-02-20" },
  Equestrian: { "2026-27": "2027-03-27" },
  Baseball: { "2026-27": "2027-05-30" },
  Softball: { "2026-27": "2027-05-15" },
  "M Golf": { "2026-27": "2027-04-25" },
  "W Golf": { "2026-27": "2027-04-18" },
  "Outdoor T&F": { "2026-27": "2027-05-15" },
  "W Outdoor T&F": { "2026-27": "2027-05-15" },
  "M Tennis": { "2026-27": "2027-04-25" },
  "W Tennis": { "2026-27": "2027-04-25" },
};

/** Next Big 12 championship session when Reed has not set a date. Football 2026 is already decided. */
export const NCAA_BIG12_NEXT_POSTSEASON: Record<string, Record<string, string>> = {
  Basketball: { "2026-27": "2027-03-13" },
  "W Basketball": { "2026-27": "2027-03-10" },
  Baseball: { "2026-27": "2027-05-29" },
  Softball: { "2026-27": "2027-05-15" },
  "M Golf": { "2026-27": "2027-04-25" },
  "W Golf": { "2026-27": "2027-04-18" },
  Gymnastics: { "2026-27": "2027-03-21" },
  "Indoor T&F": { "2026-27": "2027-02-27" },
  "W Indoor T&F": { "2026-27": "2027-02-27" },
  "Outdoor T&F": { "2026-27": "2027-05-16" },
  "W Outdoor T&F": { "2026-27": "2027-05-16" },
  "Swimming/Diving": { "2026-27": "2027-02-25" },
  "W Swimming/Diving": { "2026-27": "2027-02-25" },
  "M Tennis": { "2026-27": "2027-04-24" },
  "W Tennis": { "2026-27": "2027-04-24" },
  Wrestling: { "2026-27": "2027-03-08" },
  Equestrian: { "2026-27": "2027-03-28" },
  Rowing: { "2026-27": "2027-05-16" },
  "W Lacrosse": { "2026-27": "2027-05-02" },
  "Beach Volleyball": { "2026-27": "2027-05-08" },
};

/** Next Big Ten championship session when Reed has not set a date. Fall 2026 titles are already decided. */
export const NCAA_BIGTEN_NEXT_POSTSEASON: Record<string, Record<string, string>> = {
  Basketball: { "2026-27": "2027-03-14" },
  "W Basketball": { "2026-27": "2027-03-07" },
  Baseball: { "2026-27": "2027-05-29" },
  Softball: { "2026-27": "2027-05-15" },
  Wrestling: { "2026-27": "2027-03-08" },
  "M Hockey": { "2026-27": "2027-03-21" },
  Gymnastics: { "2026-27": "2027-03-21" },
  "M Gymnastics": { "2026-27": "2027-04-04" },
  "Indoor T&F": { "2026-27": "2027-02-27" },
  "W Indoor T&F": { "2026-27": "2027-02-27" },
  "Outdoor T&F": { "2026-27": "2027-05-15" },
  "W Outdoor T&F": { "2026-27": "2027-05-15" },
  "Swimming/Diving": { "2026-27": "2027-02-26" },
  "W Swimming/Diving": { "2026-27": "2027-02-26" },
  "M Golf": { "2026-27": "2027-04-25" },
  "W Golf": { "2026-27": "2027-04-18" },
  "M Tennis": { "2026-27": "2027-04-25" },
  "W Tennis": { "2026-27": "2027-04-25" },
  "M Lacrosse": { "2026-27": "2027-05-02" },
  "W Lacrosse": { "2026-27": "2027-05-02" },
  Rowing: { "2026-27": "2027-05-16" },
};

/** Next Egg Bowl / rivalry dates. Football 2026 is already on the sheet. */
export const NCAA_EGGBOWL_NEXT_POSTSEASON: Record<string, Record<string, string>> = {
  Football: { "2027-28": "2027-11-25" },
  Basketball: { "2026-27": "2027-02-21" },
  Baseball: { "2026-27": "2027-04-24" },
  "W Basketball": { "2026-27": "2027-02-14" },
  Softball: { "2026-27": "2027-04-17" },
  "M Tennis": { "2026-27": "2027-04-10" },
  "W Tennis": { "2026-27": "2027-04-10" },
};

export function emptyFieldSlot(): NcaaFieldSlot {
  return { remaining: [], eliminated: [], nextDate: "" };
}

function cleanNames(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const names: string[] = [];
  const seen = new Set<string>();
  for (const raw of value) {
    if (typeof raw !== "string") continue;
    const name = raw.trim().slice(0, MAX_NAME);
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    names.push(name);
    if (names.length >= MAX_FIELD) break;
  }
  return names;
}

export function sanitizeFieldSlot(value: unknown): NcaaFieldSlot | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const remaining = cleanNames(row.remaining);
  const remainingKeys = new Set(remaining.map((name) => name.toLowerCase()));
  const eliminated = cleanNames(row.eliminated).filter((name) => !remainingKeys.has(name.toLowerCase()));
  const nextDate = typeof row.nextDate === "string" && DATE_RE.test(row.nextDate) ? row.nextDate : "";
  if (!remaining.length && !eliminated.length && !nextDate) return null;
  return { remaining, eliminated, nextDate };
}

export function sanitizeFieldOverrides(value: unknown): NcaaFieldOverrides {
  if (!value || typeof value !== "object") return EMPTY_FIELD_OVERRIDES;
  const next: NcaaFieldOverrides = {};
  for (const [sportId, byYear] of Object.entries(value as Record<string, unknown>)) {
    if (!SPORT_IDS.has(sportId) || !byYear || typeof byYear !== "object") continue;
    const years: Record<string, NcaaFieldSlot> = {};
    for (const [year, raw] of Object.entries(byYear as Record<string, unknown>)) {
      if (!YEAR_RE.test(year)) continue;
      const slot = sanitizeFieldSlot(raw);
      if (slot) years[year] = slot;
    }
    if (Object.keys(years).length > 0) next[sportId] = years;
  }
  return Object.keys(next).length > 0 ? next : EMPTY_FIELD_OVERRIDES;
}

export function fieldSlot(
  sportId: string,
  year: string,
  fields?: NcaaFieldOverrides | null,
): NcaaFieldSlot {
  return fields?.[sportId]?.[year] ?? emptyFieldSlot();
}

function writeField(
  fields: NcaaFieldOverrides,
  sportId: string,
  year: string,
  slot: NcaaFieldSlot,
): NcaaFieldOverrides {
  const empty = !slot.remaining.length && !slot.eliminated.length && !slot.nextDate;
  const nextSport = { ...(fields[sportId] ?? {}) };
  if (empty) delete nextSport[year];
  else nextSport[year] = slot;
  const next = { ...fields };
  if (Object.keys(nextSport).length > 0) next[sportId] = nextSport;
  else delete next[sportId];
  return Object.keys(next).length > 0 ? next : EMPTY_FIELD_OVERRIDES;
}

function hasName(names: string[], name: string): boolean {
  const needle = name.trim().toLowerCase();
  return names.some((item) => item.toLowerCase() === needle);
}

function withoutName(names: string[], name: string): string[] {
  const needle = name.trim().toLowerCase();
  return names.filter((item) => item.toLowerCase() !== needle);
}

export function addFieldTeam(
  fields: NcaaFieldOverrides,
  sportId: string,
  year: string,
  name: string,
): NcaaFieldOverrides {
  const trimmed = name.trim().slice(0, MAX_NAME);
  if (!trimmed) return fields;
  const slot = fieldSlot(sportId, year, fields);
  if (hasName(slot.remaining, trimmed)) return fields;
  return writeField(fields, sportId, year, {
    remaining: [...slot.remaining, trimmed].slice(0, MAX_FIELD),
    eliminated: withoutName(slot.eliminated, trimmed),
    nextDate: slot.nextDate,
  });
}

export function eliminateFieldTeam(
  fields: NcaaFieldOverrides,
  sportId: string,
  year: string,
  name: string,
): NcaaFieldOverrides {
  const slot = fieldSlot(sportId, year, fields);
  if (!hasName(slot.remaining, name)) return fields;
  return writeField(fields, sportId, year, {
    remaining: withoutName(slot.remaining, name),
    eliminated: hasName(slot.eliminated, name) ? slot.eliminated : [...slot.eliminated, name],
    nextDate: slot.nextDate,
  });
}

export function restoreFieldTeam(
  fields: NcaaFieldOverrides,
  sportId: string,
  year: string,
  name: string,
): NcaaFieldOverrides {
  const slot = fieldSlot(sportId, year, fields);
  if (!hasName(slot.eliminated, name)) return fields;
  return writeField(fields, sportId, year, {
    remaining: hasName(slot.remaining, name) ? slot.remaining : [...slot.remaining, name].slice(0, MAX_FIELD),
    eliminated: withoutName(slot.eliminated, name),
    nextDate: slot.nextDate,
  });
}

export function setFieldDate(
  fields: NcaaFieldOverrides,
  sportId: string,
  year: string,
  nextDate: string,
): NcaaFieldOverrides {
  const slot = fieldSlot(sportId, year, fields);
  const date = DATE_RE.test(nextDate) ? nextDate : "";
  return writeField(fields, sportId, year, { ...slot, nextDate: date });
}

export function clearField(
  fields: NcaaFieldOverrides,
  sportId: string,
  year: string,
): NcaaFieldOverrides {
  return writeField(fields, sportId, year, emptyFieldSlot());
}

export function nextPostseasonDate(
  sportId: string,
  year: string,
  fields?: NcaaFieldOverrides | null,
  upcoming: Record<string, Record<string, string>> = NCAA_NATIONAL_DATA.upcoming,
  seeded: Record<string, Record<string, string>> = NCAA_NEXT_POSTSEASON,
): string | undefined {
  const override = fields?.[sportId]?.[year]?.nextDate;
  if (override) return override;
  return upcoming[sportId]?.[year] ?? seeded[sportId]?.[year];
}

export function schoolsForField(names: string[]): NcaaSchool[] {
  return names.map((name) => {
    const school = schoolByName(name);
    if (school) return school;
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
  });
}
