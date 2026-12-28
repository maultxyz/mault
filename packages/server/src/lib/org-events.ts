import {
  addCalendarDays,
  hasOrgEventField,
  isOrgEventFinished,
  orgEventDetailsFromInput,
  type OrgEvent,
  type OrgEventInput,
} from "@magic-vault/shared";
import { and, asc, eq, gte, isNull, ne, or } from "drizzle-orm";
import type { Transaction } from "../db";
import { orgEvents } from "../db/schema";

export function liveOrgEventOf(orgId: string, guid: string) {
  return and(eq(orgEvents.orgId, orgId), eq(orgEvents.guid, guid), eq(orgEvents.isDeleted, false));
}

export function toOrgEventValues(input: OrgEventInput) {
  const endsOn =
    hasOrgEventField(input.kind, "endsOn") && input.endsOn > input.startsOn ? input.endsOn : null;
  const repeats = endsOn ? "none" : input.repeats;
  return {
    kind: input.kind,
    title: input.title,
    description: input.description,
    location: input.location,
    url: input.url || null,
    startsOn: input.startsOn,
    endsOn,
    startTime: input.startTime || null,
    endTime: input.endTime || null,
    timeZone: input.timeZone,
    details: orgEventDetailsFromInput(input),
    repeats,
    repeatsUntil: repeats === "none" ? null : input.repeatsUntil || null,
  };
}

const ORG_EVENT_COLUMNS = {
  guid: orgEvents.guid,
  kind: orgEvents.kind,
  title: orgEvents.title,
  description: orgEvents.description,
  location: orgEvents.location,
  url: orgEvents.url,
  startsOn: orgEvents.startsOn,
  endsOn: orgEvents.endsOn,
  startTime: orgEvents.startTime,
  endTime: orgEvents.endTime,
  timeZone: orgEvents.timeZone,
  repeats: orgEvents.repeats,
  repeatsUntil: orgEvents.repeatsUntil,
  details: orgEvents.details,
};

export function loadOrgEvents(tx: Transaction, orgId: string): Promise<OrgEvent[]> {
  return tx
    .select(ORG_EVENT_COLUMNS)
    .from(orgEvents)
    .where(and(eq(orgEvents.orgId, orgId), eq(orgEvents.isDeleted, false)))
    .orderBy(asc(orgEvents.startsOn), asc(orgEvents.startTime), asc(orgEvents.id));
}

export async function loadCurrentOrgEvents(
  tx: Transaction,
  orgId: string,
  now: Date,
): Promise<OrgEvent[]> {
  const earliestDay = addCalendarDays(now.toISOString().slice(0, 10), -2);
  const rows = await tx
    .select(ORG_EVENT_COLUMNS)
    .from(orgEvents)
    .where(
      and(
        eq(orgEvents.orgId, orgId),
        eq(orgEvents.isDeleted, false),
        or(
          gte(orgEvents.startsOn, earliestDay),
          gte(orgEvents.endsOn, earliestDay),
          and(
            ne(orgEvents.repeats, "none"),
            or(isNull(orgEvents.repeatsUntil), gte(orgEvents.repeatsUntil, earliestDay)),
          ),
        ),
      ),
    )
    .orderBy(asc(orgEvents.startsOn), asc(orgEvents.id));
  return rows.filter((event) => !isOrgEventFinished(event, now));
}
