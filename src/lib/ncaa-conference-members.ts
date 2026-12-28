import { schoolByName, type NcaaSchool } from "./ncaa-schools";

/**
 * Schools that have ever been members of a conference (full, former, or
 * sport-specific affiliates). Conference champion pickers are limited to
 * these pools. National and Rivalries still search every NCAA school.
 *
 * Sources:
 * - Current 2024– members for ACC / SEC / Big 12 / Big Ten.
 * - Former full members (Maryland in the ACC, Nebraska in the Big 12,
 *   Georgia Tech / Tulane in the SEC, Butler / California / Chicago /
 *   Drake / Iowa State / Missouri in the Big Ten, …).
 * - Unique champion names from the Numbers ACC and SEC sheets and the
 *   Wikipedia Big 12 / Big Ten conference-champion lists, captured in
 *   commit d5f6cc6 before those boards were cleared for Reed to fill.
 * - Title-winning affiliates (Johns Hopkins lacrosse in the Big Ten;
 *   Denver gymnastics and Florida / Florida State in the Big 12).
 * - Notre Dame: ACC member except football; Big Ten hockey affiliate.
 */
const ACC_EVER_MEMBERS = [
  "Boston College",
  "California",
  "Clemson",
  "Duke",
  "Florida State",
  "Georgia Tech",
  "Louisville",
  "Maryland",
  "Miami",
  "NC State",
  "North Carolina",
  "Notre Dame",
  "Pittsburgh",
  "SMU",
  "South Carolina",
  "Stanford",
  "Syracuse",
  "Virginia",
  "Virginia Tech",
  "Wake Forest",
] as const;

const SEC_EVER_MEMBERS = [
  "Alabama",
  "Arkansas",
  "Auburn",
  "Florida",
  "Georgia",
  "Georgia Tech",
  "Kentucky",
  "LSU",
  "Mississippi State",
  "Missouri",
  "Oklahoma",
  "Ole Miss",
  "South Carolina",
  "Tennessee",
  "Texas",
  "Texas A&M",
  "Tulane",
  "Vanderbilt",
] as const;

const BIG12_EVER_MEMBERS = [
  "Arizona",
  "Arizona State",
  "Baylor",
  "BYU",
  "Cincinnati",
  "Colorado",
  "Denver",
  "Florida",
  "Florida State",
  "Houston",
  "Iowa State",
  "Kansas",
  "Kansas State",
  "Missouri",
  "Nebraska",
  "Oklahoma",
  "Oklahoma State",
  "TCU",
  "Texas",
  "Texas A&M",
  "Texas Tech",
  "UCF",
  "Utah",
  "West Virginia",
] as const;

const BIGTEN_EVER_MEMBERS = [
  "Butler",
  "California",
  "Chicago",
  "Drake",
  "Illinois",
  "Indiana",
  "Iowa",
  "Iowa State",
  "Johns Hopkins",
  "Maryland",
  "Michigan",
  "Michigan State",
  "Minnesota",
  "Missouri",
  "Nebraska",
  "Northwestern",
  "Notre Dame",
  "Ohio State",
  "Oregon",
  "Penn State",
  "Purdue",
  "Rutgers",
  "UCLA",
  "USC",
  "Washington",
  "Wisconsin",
] as const;

const EVER_MEMBERS: Record<string, readonly string[]> = {
  acc: ACC_EVER_MEMBERS,
  sec: SEC_EVER_MEMBERS,
  big12: BIG12_EVER_MEMBERS,
  bigten: BIGTEN_EVER_MEMBERS,
};

function schoolsForNames(names: readonly string[]): NcaaSchool[] {
  const seen = new Set<string>();
  const schools: NcaaSchool[] = [];
  for (const name of names) {
    const school = schoolByName(name);
    if (!school || seen.has(school.id)) continue;
    seen.add(school.id);
    schools.push(school);
  }
  return schools.sort((left, right) => left.name.localeCompare(right.name));
}

/** Conference champion-picker pool, or undefined to search every school. */
export function conferencePickerPool(boardId: string): NcaaSchool[] | undefined {
  const names = EVER_MEMBERS[boardId];
  if (!names) return undefined;
  return schoolsForNames(names);
}

export function conferenceMemberNames(boardId: string): readonly string[] | undefined {
  return EVER_MEMBERS[boardId];
}
