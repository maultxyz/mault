import type { z } from "zod";
import type {
  ORG_EVENT_ACTIVITIES,
  ORG_EVENT_KINDS,
  ORG_EVENT_REPEATS,
} from "../constants/org-events.constant";
import type { orgEventFormSchema } from "../schemas/org-events.schema";

export type OrgEventRepeats = (typeof ORG_EVENT_REPEATS)[number];

export type OrgEventKind = (typeof ORG_EVENT_KINDS)[number];

export type OrgEventActivity = (typeof ORG_EVENT_ACTIVITIES)[number];

export interface OrgEventDetails {
  game: string;
  format: string;
  entryFee: string;
  prizes: string;
  maxPlayers: number | null;
  booth: string;
  activities: OrgEventActivity[];
}

export type OrgEventKindField = "endsOn" | keyof OrgEventDetails;

export type OrgEventFormValues = z.input<typeof orgEventFormSchema>;

export type OrgEventInput = z.output<typeof orgEventFormSchema>;

export interface OrgEvent {
  guid: string;
  kind: OrgEventKind;
  title: string;
  description: string;
  location: string;
  url: string | null;
  startsOn: string;
  endsOn: string | null;
  startTime: string | null;
  endTime: string | null;
  timeZone: string;
  repeats: OrgEventRepeats;
  repeatsUntil: string | null;
  details: OrgEventDetails;
}

export interface OrgEventOccurrence {
  event: OrgEvent;
  day: string;
}
