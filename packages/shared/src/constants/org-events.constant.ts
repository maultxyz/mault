import type {
  OrgEventDetails,
  OrgEventKind,
  OrgEventKindField,
} from "../interfaces/org-events.interface";

export const ORG_EVENTS_API_PATH = "/org-events";
export const ORG_EVENT_REPEATS = ["none", "weekly", "biweekly", "monthly"] as const;
export const ORG_EVENT_KINDS = [
  "tournament",
  "prerelease",
  "league",
  "casualPlay",
  "learnToPlay",
  "tradeNight",
  "convention",
  "buyingDay",
  "sale",
  "other",
] as const;
export const DEFAULT_ORG_EVENT_KIND = "tournament";
export const ORG_EVENT_ACTIVITIES = ["selling", "buying", "trading", "grading"] as const;
export const ORG_EVENT_KIND_FIELDS: Record<OrgEventKind, readonly OrgEventKindField[]> = {
  tournament: ["endsOn", "game", "format", "entryFee", "maxPlayers", "prizes"],
  prerelease: ["endsOn", "game", "format", "entryFee", "maxPlayers", "prizes"],
  league: ["game", "format", "entryFee", "maxPlayers", "prizes"],
  casualPlay: ["game", "format", "entryFee", "maxPlayers"],
  learnToPlay: ["game", "entryFee", "maxPlayers"],
  tradeNight: ["game", "entryFee"],
  convention: ["endsOn", "booth", "activities", "game", "entryFee"],
  buyingDay: ["endsOn", "game"],
  sale: ["endsOn", "game"],
  other: ["endsOn", "game", "entryFee", "maxPlayers"],
};
export const ORG_EVENT_FORMAT_SUGGESTIONS = [
  "Commander",
  "Standard",
  "Modern",
  "Pioneer",
  "Pauper",
  "Legacy",
  "Vintage",
  "Expanded",
  "Booster Draft",
  "Sealed",
  "Cube Draft",
  "Two-Headed Giant",
] as const;
export const EMPTY_ORG_EVENT_DETAILS: OrgEventDetails = {
  game: "",
  format: "",
  entryFee: "",
  prizes: "",
  maxPlayers: null,
  booth: "",
  activities: [],
};
export const ORG_EVENT_SHORT_DETAIL_MAX_LENGTH = 60;
export const ORG_EVENT_PRIZES_MAX_LENGTH = 300;
export const ORG_EVENT_MAX_PLAYERS_PATTERN = /^[1-9]\d{0,3}$/;
export const ORG_EVENT_MAX_DAYS = 31;
export const ORG_EVENT_TITLE_MAX_LENGTH = 80;
export const ORG_EVENT_DESCRIPTION_MAX_LENGTH = 500;
export const ORG_EVENT_LOCATION_MAX_LENGTH = 120;
export const ORG_EVENT_TIME_ZONE_MAX_LENGTH = 64;
export const ORG_EVENTS_MAX = 100;
export const ORG_EVENT_DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
export const ORG_EVENT_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
export const ORG_EVENT_UPCOMING_HORIZON_DAYS = 366;
export const DAYS_PER_WEEK = 7;
