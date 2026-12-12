import { CBB_D1_SCHOOL_ROWS } from "./cbb-d1-schools";

export type NcaaSchool = {
  id: string;
  name: string;
  shortName: string;
  abbreviation: string;
  color: string | null;
  alternateColor: string | null;
  logo: string | null;
  aliases: string[];
};

function school(
  id: string,
  name: string,
  shortName: string,
  abbreviation: string,
  color: string | null,
  alternateColor: string | null,
  aliases: readonly string[] = [],
): NcaaSchool {
  const logo = /^\d+$/.test(id)
    ? `https://a.espncdn.com/i/teamlogos/ncaa/500/${id}.png`
    : null;
  return { id, name, shortName, abbreviation, color, alternateColor, logo, aliases: [...aliases] };
}

function normalizeSchoolName(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’.]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function mergeSchoolLists(primary: NcaaSchool[], extra: NcaaSchool[]): NcaaSchool[] {
  const byId = new Map<string, NcaaSchool>();
  for (const item of primary) {
    byId.set(item.id, { ...item, aliases: [...item.aliases] });
  }
  for (const item of extra) {
    const existing = byId.get(item.id);
    if (!existing) {
      byId.set(item.id, { ...item, aliases: [...item.aliases] });
      continue;
    }
    const seen = new Set(
      [existing.name, existing.shortName, existing.abbreviation, ...existing.aliases].map(normalizeSchoolName),
    );
    for (const name of [item.name, item.shortName, item.abbreviation, ...item.aliases]) {
      const key = normalizeSchoolName(name);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      existing.aliases.push(name);
    }
    if (!existing.logo && item.logo) existing.logo = item.logo;
    if (!existing.color && item.color) existing.color = item.color;
    if (!existing.alternateColor && item.alternateColor) existing.alternateColor = item.alternateColor;
  }
  return [...byId.values()].sort((left, right) => left.name.localeCompare(right.name));
}

const CHAMPIONSHIP_SCHOOLS: NcaaSchool[] = [
  school("2006", "Akron", "Akron", "AKR", "041e42", "c5b783"),
  school("333", "Alabama", "Alabama", "ALA", "9e1b32", "ffffff"),
  school("298", "Alaska Fairbanks", "Alaska", "AKFB", "0055a5", "ffc72c"),
  school("12", "Arizona", "Arizona", "ARIZ", "cc0033", "003366"),
  school("9", "Arizona State", "ASU", "ASU", "ffc627", "8c1d40"),
  school("8", "Arkansas", "Arkansas", "ARK", "a32136", "ffffff"),
  school("349", "Army", "Army", "ARMY", "000000", "d3bc8d"),
  school("2", "Auburn", "Auburn", "AUB", "002b5c", "f26522"),
  school("augusta-state", "Augusta State", "Augusta State", "AUG", "002f6c", "ffffff"),
  school("239", "Baylor", "Baylor", "BAY", "154734", "ffb81c"),
  school("103", "Boston College", "BC", "BC", "8c2232", "dbcca6"),
  school("104", "Boston University", "Boston U", "BU", "cc0000", "ffffff", ["Boston"]),
  school("189", "Bowling Green", "Bowling Green", "BGSU", "fd5000", "4f2c1d"),
  school("225", "Brown", "Brown", "BRWN", "411e09", "949300"),
  school("252", "BYU", "BYU", "BYU", "0047ba", "002e5d"),
  school("25", "California", "Cal", "CAL", "041e42", "ffc72c"),
  school("ccny", "CCNY", "CCNY", "CCNY", "1d3c6e", "ffd200"),
  school("80", "Chicago", "Chicago", "CHI", "800000", "ffffff"),
  school("2132", "Cincinnati", "Cincinnati", "CIN", "000000", "e00122"),
  school("2137", "Clarkson", "Clarkson", "CLAR", "1e293b", null),
  school("228", "Clemson", "Clemson", "CLEM", "f56600", "ffffff"),
  school("324", "Coastal Carolina", "Coastal Carolina", "CCU", "006f71", "a27752"),
  school("38", "Colorado", "Colorado", "COLO", "cfb87c", "000000"),
  school("2144", "Colorado College", "Colorado College", "COLC", "1e293b", null),
  school("171", "Columbia", "Columbia", "COLU", "7ba4db", "183863"),
  school("41", "Connecticut", "UConn", "CONN", "0c2340", "a2aaad", ["UConn"]),
  school("172", "Cornell", "Cornell", "COR", "b31b1b", "ffffff"),
  school("2239", "CSU Fullerton", "Fullerton", "CSUF", "003767", "ff8300"),
  school("159", "Dartmouth", "Dartmouth", "DART", "005730", "000000"),
  school("48", "Delaware", "Delaware", "DEL", "00539f", "ffd200"),
  school("2172", "Denver", "Denver", "DEN", "98002e", "a8996e"),
  school("2181", "Drake", "Drake", "DRKE", "005596", "bec0c2"),
  school("150", "Duke", "Duke", "DUKE", "00539b", "ffffff"),
  school("161", "Fairleigh Dickinson", "FDU", "FDU", "72293c", "28334a"),
  school("57", "Florida", "Florida", "FLA", "0021a5", "fa4616"),
  school("52", "Florida State", "FSU", "FSU", "782f40", "ceb888"),
  school("278", "Fresno State", "Fresno State", "FRES", "b1102b", "13284c"),
  school("2244", "George Mason", "George Mason", "GMU", "016600", "ecb010"),
  school("46", "Georgetown", "Georgetown", "GTWN", "110E42", "001c58"),
  school("61", "Georgia", "Georgia", "UGA", "ba0c2f", "2c2a29"),
  school("59", "Georgia Tech", "Ga Tech", "GT", "b3a369", "ffffff", ["Ga Tech"]),
  school("173", "Hartwick", "Hartwick", "HRTW", "000000", null),
  school("108", "Harvard", "Harvard", "HARV", "990000", "dbdbdb"),
  school("62", "Hawaii", "Hawaii", "HAW", "005737", "000000"),
  school("107", "Holy Cross", "Holy Cross", "HC", "582c83", "ffffff"),
  school("248", "Houston", "Houston", "HOU", "c8102e", "ffffff"),
  school("47", "Howard", "Howard", "HOW", "003a63", "e51937"),
  school("356", "Illinois", "Illinois", "ILL", "ff5f05", "13294b"),
  school("84", "Indiana", "Indiana", "IU", "970310", "ffffff"),
  school("282", "Indiana State", "Indiana State", "INST", "00669a", "f0f0f0"),
  school("2294", "Iowa", "Iowa", "IOWA", "231f20", "fcd116"),
  school("66", "Iowa State", "Iowa St", "ISU", "ae192d", "ffc72a"),
  school("55", "Jacksonville State", "Jax St", "JXST", "cc0000", "000000"),
  school("256", "James Madison", "James Madison", "JMU", "450084", "cbb677"),
  school("118", "Johns Hopkins", "Johns Hopkins", "JHU", "002d72", "68ace5"),
  school("2305", "Kansas", "Kansas", "KU", "0051ba", "e8000d"),
  school("96", "Kentucky", "Kentucky", "UK", "0033a0", "ffffff"),
  school("2325", "La Salle", "La Salle", "LAS", "003356", "ffce00"),
  school("322", "Lafayette", "Lafayette", "LAF", "790000", "a59474", ["Lafeyette"]),
  school("285", "Lake Superior State", "Lake Superior State", "LSS", "1e293b", null),
  school("lewis", "Lewis", "Lewis", "LEW", "8c1d40", "c4a574"),
  school("299", "Long Beach State", "Long Beach", "LBSU", "000000", "f1f2f3"),
  school("2348", "Louisiana Tech", "Louisiana Tech", "LT", "003087", "cb333b"),
  school("97", "Louisville", "Louisville", "LOU", "c9001f", "ffffff", ["Louisvlle"]),
  school("2352", "Loyola (MD)", "Loyola MD", "L-MD", "76a7a0", "c9cbca"),
  school("2350", "Loyola Chicago", "Loyola Chicago", "LUC", "9d1244", null),
  school("99", "LSU", "LSU", "LSU", "461d76", "fdd023"),
  school("311", "Maine", "Maine", "ME", "127dbe", null),
  school("2363", "Manhattan", "Manhattan", "MAN", "4f8537", "b5b7ba"),
  school("269", "Marquette", "Marquette", "MARQ", "003366", "ffcc00"),
  school("276", "Marshall", "Marshall", "MRSH", "00b140", "000000"),
  school("120", "Maryland", "Maryland", "MD", "ce1126", "ffffff"),
  school("113", "Massachusetts", "UMass", "MASS", "881c1c", "ffffff"),
  school("mckendree", "McKendree", "McKendree", "MCK", "4e2a84", "c5a354"),
  school("2390", "Miami", "Miami", "MIA", "f47423", "035131", ["Miami (FL)"]),
  school("130", "Michigan", "Michigan", "MICH", "00274c", "ffcb05"),
  school("127", "Michigan State", "MSU", "MSU", "173f35", "ffffff"),
  school("2392", "Michigan Tech", "Michigan Tech", "MTU", "000000", null),
  school("135", "Minnesota", "Minnesota", "MINN", "5e0a2f", "fab41c"),
  school("134", "Minnesota Duluth", "UMD", "UMD", "7a0019", "ffcc33"),
  school("344", "Mississippi State", "Miss St", "MSST", "5d1725", "c1c6c8", ["Mississipi State"]),
  school("142", "Missouri", "Missouri", "MIZ", "f1b82d", "000000"),
  school("93", "Murray State", "Murray State", "MUR", "002148", "000e00"),
  school("2426", "Navy", "Navy", "NAVY", "00225b", "b5a67c"),
  school("152", "NC State", "NC State", "NCSU", "cc0000", "ffffff"),
  school("158", "Nebraska", "Nebraska", "NEB", "e31937", "ffffff"),
  school("160", "New Hampshire", "New Hampshire", "UNH", "004990", "c3c4c6"),
  school("167", "New Mexico", "New Mexico", "UNM", "ba0c2f", "a7a8aa"),
  school("153", "North Carolina", "UNC", "UNC", "7bafd4", "13294b", ["UNC"]),
  school("155", "North Dakota", "North Dakota", "UND", "00A26B", "c2c3c0"),
  school("249", "North Texas", "North Texas", "UNT", "068f33", "ffffff"),
  school("2464", "Northern Arizona", "NAU", "NAU", "003976", "1b3069"),
  school("2460", "Northern Iowa", "Northern Iowa", "UNI", "473282", "ffffff"),
  school("128", "Northern Michigan", "Northern Michigan", "NMI", "000000", null),
  school("77", "Northwestern", "Northwestern", "NU", "492f92", "ffffff"),
  school("87", "Notre Dame", "Notre Dame", "ND", "062340", "c99700"),
  school("194", "Ohio State", "Ohio St", "OSU", "ba0c2f", "a8adb4"),
  school("201", "Oklahoma", "Oklahoma", "OU", "990000", "ffffff"),
  school("197", "Oklahoma State", "OkSt", "OKST", "fe5c00", "000000"),
  school("295", "Old Dominion", "Old Dominion", "ODU", "003768", "a1d2f1"),
  school("145", "Ole Miss", "Ole Miss", "MISS", "13294b", "cf142b"),
  school("2483", "Oregon", "Oregon", "ORE", "00934b", "fff41b"),
  school("204", "Oregon State", "Oregon St", "ORST", "dc4405", "000000"),
  school("279", "Pacific", "Pacific", "PAC", "F47820", "c2c3c0"),
  school("219", "Penn", "Penn", "PENN", "082A74", "a6163d", ["Pennsylvania"]),
  school("213", "Penn State", "Penn St", "PSU", "061440", "ffffff"),
  school("2492", "Pepperdine", "Pepperdine", "PEPP", "003A72", "dc762f"),
  school("221", "Pittsburgh", "Pittsburgh", "PITT", "003594", "ffb81c"),
  school("2501", "Portland", "Portland", "PORT", "330072", "a8b3ba"),
  school("163", "Princeton", "Princeton", "PRIN", "000000", "ff6000"),
  school("2507", "Providence", "Providence", "PROV", "000000", "a3a19e"),
  school("2509", "Purdue", "Purdue", "PUR", "ceb888", "000000"),
  school("2514", "Quinnipiac", "Quinnipiac", "QUIN", "041B43", null),
  school("2528", "Rensselaer", "Rensselaer", "RPI", "1e293b", null),
  school("227", "Rhode Island", "Rhode Island", "URI", "091f3f", "5ab3e8"),
  school("242", "Rice", "Rice", "RICE", "00205b", "c1c6c8"),
  school("164", "Rutgers", "Rutgers", "RUTG", "ce0e2d", "ffffff"),
  school("139", "Saint Louis", "Saint Louis", "SLU", "00539C", "ebebeb", ["St Louis", "St. Louis"]),
  school("2534", "Sam Houston", "Sam Houston", "SHSU", "f56423", "ffffff"),
  school("21", "San Diego State", "SDSU", "SDSU", "a6192e", "000000"),
  school("2539", "San Francisco", "San Francisco", "SF", "005a36", "ffffff", ["San Fransisco"]),
  school("23", "San Jose State", "SJSU", "SJSU", "0038a8", "ffb81a"),
  school("2541", "Santa Clara", "Santa Clara", "SCU", "690b0b", "101010"),
  school("2565", "SIU Edwardsville", "SIUE", "SIUE", "eb1c23", "080808"),
  school("2567", "SMU", "SMU", "SMU", "a80000", "0033a1"),
  school("2579", "South Carolina", "South Carolina", "SC", "73000a", "000000"),
  school("79", "Southern Illinois", "SIU", "SIU", "85283D", "c2c3c0"),
  school("2599", "St. John's", "St. John's", "SJU", "d10000", "101010", ["St John's", "St. Johns", "St. John’s"]),
  school("24", "Stanford", "Stanford", "STAN", "8c1515", "ffffff"),
  school("2617", "Stephen F. Austin", "SFA", "SFA", "393996", "bec0c2", ["Stephen F Austin"]),
  school("183", "Syracuse", "Syracuse", "SYR", "000e54", "ff431b"),
  school("2628", "TCU", "TCU", "TCU", "4d1979", "ffffff"),
  school("218", "Temple", "Temple", "TEM", "a41e35", "ffffff"),
  school("2633", "Tennessee", "Tennessee", "TENN", "ff8200", "ffffff", ["Tennesssee"]),
  school("2635", "Tennessee Tech", "Tennessee Tech", "TNTC", "5A4099", "ffde00"),
  school("251", "Texas", "Texas", "TEX", "af5c37", "ffffff"),
  school("245", "Texas A&M", "Texas A&M", "TA&M", "500000", "ffffff"),
  school("2641", "Texas Tech", "Texas Tech", "TTU", "da291c", "000000"),
  school("386", "Trinity", "Trinity", "TUTX", "000000", null),
  school("2655", "Tulane", "Tulane", "TULN", "006747", "418fde"),
  school("202", "Tulsa", "Tulsa", "TLSA", "003595", "d0b787"),
  school("300", "UC Irvine", "UC Irvine", "UCI", "002B5C", "fec52e"),
  school("2540", "UC Santa Barbara", "UCSB", "UCSB", "1e1840", "febc11"),
  school("26", "UCLA", "UCLA", "UCLA", "2774ae", "f2a900"),
  school("2379", "UMES", "UMES", "UMES", "5c2301", "b5b7ba"),
  school("237", "Union (N.Y.)", "Union", "UNNY", "762334", "000000", ["Union (NY)"]),
  school("2439", "UNLV", "UNLV", "UNLV", "cf0a2c", "cac8c8"),
  school("30", "USC", "USC", "USC", "9d2235", "ffc72c"),
  school("254", "Utah", "Utah", "UTAH", "be0000", "ffffff"),
  school("2638", "UTEP", "UTEP", "UTEP", "ff8200", "041e42"),
  school("238", "Vanderbilt", "Vanderbilt", "VAN", "000000", "cfae70"),
  school("261", "Vermont", "Vermont", "UVM", "154734", "ffc72c"),
  school("222", "Villanova", "Villanova", "VILL", "00205b", "13b5ea"),
  school("259", "Virginia Tech", "Virginia Tech", "VT", "6a2c3e", "cf4520", ["VT"]),
  school("258", "Virginia", "Virginia", "UVA", "232d4b", "f84c1e", ["Virgina"]),
  school("154", "Wake Forest", "Wake Forest", "WAKE", "ceb888", "2c2a29"),
  school("264", "Washington", "Washington", "WASH", "33006f", "e8d3a2"),
  school("265", "Washington State", "Wazzu", "WSU", "a60f2d", "4d4d4d"),
  school("223", "West Chester", "West Chester", "WCHT", "000000", null),
  school("277", "West Virginia", "WVU", "WVU", "eaaa00", "002855"),
  school("2711", "Western Michigan", "WMU", "WMU", "532e1f", "f1c500"),
  school("2724", "Wichita State", "Wichita State", "WICH", "ffcd00", "27251f"),
  school("2729", "William & Mary", "William & Mary", "W&M", "115740", "f0b323"),
  school("275", "Wisconsin", "Wisconsin", "WIS", "a00000", "ffffff"),
  school("2751", "Wyoming", "Wyoming", "WYO", "492f24", "ffc425"),
  school("43", "Yale", "Yale", "YALE", "004a81", "286dc0"),
  school("2754", "Youngstown State", "Youngstown State", "YSU", "E51935", "690717"),
];

export const NCAA_SCHOOLS: NcaaSchool[] = mergeSchoolLists(
  CHAMPIONSHIP_SCHOOLS,
  CBB_D1_SCHOOL_ROWS.map((row) =>
    school(row.id, row.name, row.shortName, row.abbreviation, row.color, row.alternateColor, row.aliases ?? []),
  ),
);

const SCHOOLS_BY_ID = new Map(NCAA_SCHOOLS.map((item) => [item.id, item]));
const CHAMPIONSHIP_IDS = new Set(CHAMPIONSHIP_SCHOOLS.map((item) => item.id));

const SCHOOLS_BY_NAME = new Map<string, NcaaSchool>();
function indexSchoolName(key: string, item: NcaaSchool) {
  const normalized = normalizeSchoolName(key);
  if (!normalized || SCHOOLS_BY_NAME.has(normalized)) return;
  SCHOOLS_BY_NAME.set(normalized, item);
}
function indexSchool(item: NcaaSchool) {
  indexSchoolName(item.name, item);
  indexSchoolName(item.shortName, item);
  indexSchoolName(item.abbreviation, item);
  for (const alias of item.aliases) indexSchoolName(alias, item);
}
for (const item of NCAA_SCHOOLS) {
  if (CHAMPIONSHIP_IDS.has(item.id)) indexSchool(item);
}
for (const item of NCAA_SCHOOLS) {
  if (!CHAMPIONSHIP_IDS.has(item.id)) indexSchool(item);
}

export function schoolById(id: string | null | undefined): NcaaSchool | null {
  if (!id) return null;
  return SCHOOLS_BY_ID.get(id) ?? null;
}

export function schoolByName(name: string | null | undefined): NcaaSchool | null {
  if (!name) return null;
  return SCHOOLS_BY_NAME.get(normalizeSchoolName(name)) ?? null;
}

export function searchSchools(query: string, pool: readonly NcaaSchool[] = NCAA_SCHOOLS): NcaaSchool[] {
  const needle = normalizeSchoolName(query);
  const list = needle
    ? pool.filter((item) => {
        if (normalizeSchoolName(item.name).includes(needle)) return true;
        if (normalizeSchoolName(item.shortName).includes(needle)) return true;
        if (normalizeSchoolName(item.abbreviation).includes(needle)) return true;
        return item.aliases.some((alias) => normalizeSchoolName(alias).includes(needle));
      })
    : pool;
  return [...list].sort((left, right) => left.name.localeCompare(right.name));
}

