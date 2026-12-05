export type Team = {
  id: string;
  name: string;
  shortName: string;
  abbreviation: string;
  conference: string;
  logo: string | null;
  /** ESPN primary hex */
  color: string | null;
  /** ESPN secondary/alternate hex */
  alternateColor: string | null;
};

export type GameStatus = "scheduled" | "in_progress" | "final";

export type Game = {
  id: string;
  week: number;
  date: string;
  neutralSite: boolean;
  status: GameStatus;
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number | null;
  awayScore: number | null;
  homeName: string;
  awayName: string;
  homeLogo: string | null;
  awayLogo: string | null;
  homeColor: string | null;
  awayColor: string | null;
  homeAlternateColor: string | null;
  awayAlternateColor: string | null;
  homeIsFbs: boolean;
  awayIsFbs: boolean;
  /** ESPN conferenceCompetition, excluding championship games. */
  conferenceGame: boolean;
  championshipGame: boolean;
  /** ESPN conference group name when this is a league game. */
  conferenceGroup: string | null;
};

export type TeamGameView = {
  gameId: string;
  week: number;
  date: string;
  location: "home" | "away" | "neutral";
  opponentId: string | null;
  opponentName: string;
  opponentLogo: string | null;
  opponentIsFbs: boolean;
  opponentRank: number | null;
  result: "W" | "L" | null;
  teamScore: number | null;
  opponentScore: number | null;
  status: GameStatus;
};

export type SosSummary = {
  playedCount: number;
  playedAvgRank: number | null;
  remainingCount: number;
  remainingAvgRank: number | null;
  totalCount: number;
  totalAvgRank: number | null;
  /** Average opponent rank in wins (FCS = 139); lower = stronger wins */
  winAvgRank: number | null;
  winCount: number;
  /** Average opponent rank in losses (FCS = 139); lower = tougher losses */
  lossAvgRank: number | null;
  lossCount: number;
  fbsOpponentCount: number;
  fcsPlayed: number;
  fcsTotal: number;
};

export type WeekSnapshot = {
  week: number;
  label: string;
  /** Ordered team IDs, index 0 = rank 1 */
  rankedIds: string[];
  updatedAt: string;
  locked: boolean;
};

export type PairwiseCursor = {
  queue: string[];
  insertingId: string | null;
  lo: number;
  hi: number;
  sincePair: number;
  /** Adjacent pairs already confirmed or swapped during the preference pass. */
  scrubConfirmed?: string[];
  /** 1 = same-loss groups, 2 = blend across loss counts, 3 = done */
  scrubPhase?: 1 | 2 | 3;
  /** Team currently climbing in phase 2. */
  scrubClimbingId?: string | null;
  /** More-loss group currently blending into fewer losses (most losses first). */
  scrubBlendGroup?: number | null;
};

export type PairwiseCheckpoint = PairwiseCursor & {
  rankedIds: string[];
};

/** In-progress Build-tab pairwise session. Ballot order lives in drafts. */
export type PairwiseSession = PairwiseCursor & {
  week: number;
  history: PairwiseCheckpoint[];
};

export type RankingStore = {
  season: number;
  /** 4+ splits Preseason (-1) from Week 0; 3+ remigrates ballot into Preseason */
  schemaVersion?: number;
  activeWeek: number;
  drafts: Record<string, string[]>;
  snapshots: Record<string, WeekSnapshot>;
  pairwise?: PairwiseSession;
  playoffRace?: PlayoffRaceState;
  /** Projected CFP and non-CFP bowl occupants, keyed by bowl id. */
  bowlPicks?: BowlPicks;
  /** Official lock and pick-was-correct marks, keyed by bowl id. */
  bowlFlags?: BowlFlags;
}

/** Two clickable slots per bowl; a team can occupy only one slot. */
export type BowlPicks = Record<string, [string | null, string | null]>;

/** Per-slot marks on a bowl pick. */
export type BowlSlotFlags = {
  /** The team is the official selection for this bowl. */
  locked?: boolean;
  /** The projected pick matched the actual selection. */
  correct?: boolean;
};

export type BowlFlags = Record<string, [BowlSlotFlags, BowlSlotFlags]>;

export type PlayoffStatus = "destiny" | "alive" | "clinched" | "out-loss" | "eliminated";

/** Manual playoff-race ledger — not derived from the personal ballot. */
export type PlayoffRaceState = {
  /** Conference W-L keyed by team id. */
  records: Record<string, { wins: number; losses: number }>;
  status: Record<string, PlayoffStatus>;
  appliedGameIds: string[];
  notreDameRecord: { wins: number; losses: number };
  /** Ranked, conference-eliminated teams the user dropped from at-large. */
  playoffEliminatedIds: string[];
  /** YYYY-MM-DD the team was knocked out, keyed by team id. Editable. */
  eliminatedOn?: Record<string, string>;
  /** Spreadsheet seed applied; bump PLAYOFF_SEED_VERSION to refresh. */
  seedVersion?: number;
};

export type CfpPoll = {
  published: boolean;
  week: number | null;
  weekLabel: string | null;
  ranks: Array<{ teamId: string; rank: number; previous: number | null }>;
};

export type PhilosophyWarning = {
  type: "lost_to_higher" | "undefeated_behind_loss" | "winless_not_bottom";
  message: string;
  teamId: string;
  relatedTeamId?: string;
};

/** Actionable ballot fix for head-to-head result vs rank order. */
export type MoveSuggestion = {
  id: string;
  type: "ahead_after_loss" | "behind_after_win";
  /** Team the suggestion is about */
  teamId: string;
  relatedTeamId: string;
  winnerId: string;
  loserId: string;
  teamRank: number;
  relatedRank: number;
  message: string;
  actionLabel: string;
};

export type SeasonWeek = {
  number: number;
  label: string;
  detail: string;
  startDate: string;
  endDate: string;
};
