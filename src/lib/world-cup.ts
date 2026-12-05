/**
 * 2030 World Cup slot allocation.
 *
 * FIFA has not published a 2030-specific confederation split. The figures
 * below are the 48-team allocation the FIFA Council ratified on 9 May 2017
 * "as of the 2026 edition" (46 direct berths + a 6-team intercontinental
 * play-off for the last 2). FIFA's 2030/2034 bidding overview still cites
 * CONMEBOL's 6.5 allocation, and CONCACAF's Feb 2026 qualifying announcement
 * uses 6 direct + 1 intercontinental play-off path.
 *
 * Hosts auto-qualify from their confederation quotas (FIFA, Dec 2024 / Mar 2026):
 * Morocco, Portugal, and Spain as tournament hosts; Uruguay, Argentina, and
 * Paraguay as centenary-celebration hosts.
 *
 * @see https://inside.fifa.com/organisation/fifa-council/media-releases/fifa-council-prepares-congress-takes-key-decisions-for-the-future-of-t-2883353
 * @see https://www.fifa.com/en/tournaments/mens/worldcup/2030/articles/world-cup-2030-hosts-qualified-bidding-spain-argentina-morocco-uruguay-portugal-paraguay
 * @see https://digitalhub.fifa.com/m/5c81372fd64a6c39/original/FIFA-World-Cup-2030-and-FIFA-World-Cup-2034-Overview-of-the-Bidding-Processes.pdf
 */

export const WORLD_CUP_YEAR = 2030;
export const WORLD_CUP_FIELD_SIZE = 48;
export const INTERCONTINENTAL_PLAYOFF_SPOTS = 2;
export const INTERCONTINENTAL_PLAYOFF_TEAMS = 6;

export type FederationId = "uefa" | "caf" | "afc" | "conmebol" | "concacaf" | "ofc";
export type HostKind = "tournament" | "centenary";
export type SlotKind = "host" | "open" | "playoff";

export type WorldCupHost = {
  name: string;
  kind: HostKind;
  nationId: string;
};

export type FederationAllocation = {
  id: FederationId;
  abbr: string;
  name: string;
  region: string;
  /** Direct World Cup berths, including automatic host places. */
  directSlots: number;
  /** Teams this federation sends to the intercontinental play-off. */
  playoffTeams: number;
  hosts: WorldCupHost[];
};

export type QualifyingSlot = {
  id: string;
  index: number;
  kind: SlotKind;
  label: string;
  sublabel?: string;
};

/**
 * FIFA confederations in the user's requested order (by berths, CONMEBOL
 * before CONCACAF). UEFA has no intercontinental play-off path.
 */
export const FIFA_FEDERATIONS: FederationAllocation[] = [
  {
    id: "uefa",
    abbr: "UEFA",
    name: "UEFA",
    region: "Europe",
    directSlots: 16,
    playoffTeams: 0,
    hosts: [
      { name: "Spain", kind: "tournament", nationId: "es" },
      { name: "Portugal", kind: "tournament", nationId: "pt" },
    ],
  },
  {
    id: "caf",
    abbr: "CAF",
    name: "CAF",
    region: "Africa",
    directSlots: 9,
    playoffTeams: 1,
    hosts: [{ name: "Morocco", kind: "tournament", nationId: "ma" }],
  },
  {
    id: "afc",
    abbr: "AFC",
    name: "AFC",
    region: "Asia",
    directSlots: 8,
    playoffTeams: 1,
    hosts: [],
  },
  {
    id: "conmebol",
    abbr: "CONMEBOL",
    name: "CONMEBOL",
    region: "South America",
    directSlots: 6,
    playoffTeams: 1,
    hosts: [
      { name: "Uruguay", kind: "centenary", nationId: "uy" },
      { name: "Argentina", kind: "centenary", nationId: "ar" },
      { name: "Paraguay", kind: "centenary", nationId: "py" },
    ],
  },
  {
    id: "concacaf",
    abbr: "CONCACAF",
    name: "CONCACAF",
    region: "North & Central America, Caribbean",
    directSlots: 6,
    playoffTeams: 1,
    hosts: [],
  },
  {
    id: "ofc",
    abbr: "OFC",
    name: "OFC",
    region: "Oceania",
    directSlots: 1,
    playoffTeams: 1,
    hosts: [],
  },
];

/**
 * Hosts as their own front-page column, in the Numbers-file order
 * (tournament hosts, then centenary hosts).
 */
export const WORLD_CUP_HOSTS: WorldCupHost[] = [
  { name: "Morocco", kind: "tournament", nationId: "ma" },
  { name: "Portugal", kind: "tournament", nationId: "pt" },
  { name: "Spain", kind: "tournament", nationId: "es" },
  { name: "Argentina", kind: "centenary", nationId: "ar" },
  { name: "Paraguay", kind: "centenary", nationId: "py" },
  { name: "Uruguay", kind: "centenary", nationId: "uy" },
];

export function federationById(id: FederationId): FederationAllocation {
  const found = FIFA_FEDERATIONS.find((federation) => federation.id === id);
  if (!found) throw new Error(`Unknown federation: ${id}`);
  return found;
}

export function openDirectSlots(federation: FederationAllocation): number {
  return federation.directSlots - federation.hosts.length;
}

export function qualifyingSlots(federation: FederationAllocation): QualifyingSlot[] {
  const slots: QualifyingSlot[] = [];
  const openCount = openDirectSlots(federation);
  for (let i = 0; i < openCount; i += 1) {
    slots.push({
      id: `${federation.id}-direct-${i + 1}`,
      index: i + 1,
      kind: "open",
      label: `Spot ${i + 1}`,
    });
  }
  for (let p = 0; p < federation.playoffTeams; p += 1) {
    slots.push({
      id: `${federation.id}-playoff-${p + 1}`,
      index: openCount + p + 1,
      kind: "playoff",
      label: "Play-off",
      sublabel: "Intercontinental",
    });
  }
  return slots;
}

export type AllocationTotals = {
  fieldSize: number;
  direct: number;
  hosts: number;
  openDirect: number;
  playoffWorldCupSpots: number;
  playoffPaths: number;
  playoffField: number;
  playoffHostExtra: number;
};

export function allocationTotals(
  federations: readonly FederationAllocation[] = FIFA_FEDERATIONS,
): AllocationTotals {
  const direct = federations.reduce((sum, federation) => sum + federation.directSlots, 0);
  const hosts = federations.reduce((sum, federation) => sum + federation.hosts.length, 0);
  const playoffPaths = federations.reduce((sum, federation) => sum + federation.playoffTeams, 0);
  return {
    fieldSize: WORLD_CUP_FIELD_SIZE,
    direct,
    hosts,
    openDirect: direct - hosts,
    playoffWorldCupSpots: INTERCONTINENTAL_PLAYOFF_SPOTS,
    playoffPaths,
    playoffField: INTERCONTINENTAL_PLAYOFF_TEAMS,
    playoffHostExtra: INTERCONTINENTAL_PLAYOFF_TEAMS - playoffPaths,
  };
}

export function isFederationId(value: string): value is FederationId {
  return FIFA_FEDERATIONS.some((federation) => federation.id === value);
}
