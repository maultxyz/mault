import { DEFAULT_CHANNEL_LAYOUT } from "@magic-vault/shared";
import { eq, sql } from "drizzle-orm";
import type { Transaction } from "../db";
import { devices } from "../db/schema";
import type { DeviceIdentity } from "./interfaces/devices";
import { readOrgSettingsResource } from "./org-resource-read-cache";

async function lockOrgDevices(tx: Transaction, orgId: string) {
  await tx.execute(
    sql`SELECT pg_advisory_xact_lock(hashtext(${`devices:${orgId}`}))`,
  );
}

async function findFirstDevice(tx: Transaction, orgId: string) {
  return tx.query.devices.findFirst({
    where: (t, { eq, and }) => and(eq(t.orgId, orgId), eq(t.isDeleted, false)),
    orderBy: (t, { asc }) => asc(t.id),
  });
}

export async function getOrCreateDevice(tx: Transaction, orgId: string) {
  const existing = await findFirstDevice(tx, orgId);
  if (existing) return existing;

  await lockOrgDevices(tx, orgId);
  const raced = await findFirstDevice(tx, orgId);
  if (raced) return raced;

  const [inserted] = await tx
    .insert(devices)
    .values({ orgId, channelLayout: DEFAULT_CHANNEL_LAYOUT })
    .returning();
  return inserted;
}

export async function listOrgDevices(tx: Transaction, orgId: string) {
  await getOrCreateDevice(tx, orgId);
  return tx.query.devices.findMany({
    where: (t, { eq, and }) => and(eq(t.orgId, orgId), eq(t.isDeleted, false)),
    orderBy: (t, { asc }) => asc(t.id),
  });
}

export async function resolveDeviceByHardwareId(
  tx: Transaction,
  orgId: string,
  hardwareId: string,
) {
  await lockOrgDevices(tx, orgId);

  const existing = await tx.query.devices.findFirst({
    where: (t, { and, eq }) =>
      and(
        eq(t.orgId, orgId),
        eq(t.hardwareId, hardwareId),
        eq(t.isDeleted, false),
      ),
  });
  if (existing) return existing;

  const unclaimed = await tx.query.devices.findFirst({
    where: (t, { and, eq, isNull }) =>
      and(eq(t.orgId, orgId), isNull(t.hardwareId), eq(t.isDeleted, false)),
    orderBy: (t, { asc }) => asc(t.id),
  });
  if (unclaimed) {
    const [claimed] = await tx
      .update(devices)
      .set({ hardwareId, updatedAt: new Date() })
      .where(eq(devices.id, unclaimed.id))
      .returning();
    return claimed;
  }

  const [inserted] = await tx
    .insert(devices)
    .values({
      orgId,
      hardwareId,
      name: `Card Sorter ${hardwareId}`,
      channelLayout: DEFAULT_CHANNEL_LAYOUT,
    })
    .returning();
  return inserted;
}

export function readDeviceIdentity(
  tx: Transaction,
  orgId: string,
  guid: string,
): Promise<DeviceIdentity | null> {
  return readOrgSettingsResource(orgId, `devices:identity:${guid}`, async () => {
    const device = await getDeviceByGuid(tx, orgId, guid);
    return device && { id: device.id, moduleCount: device.moduleCount };
  });
}

export async function getDeviceByGuid(
  tx: Transaction,
  orgId: string,
  guid: string,
) {
  const row = await tx.query.devices.findFirst({
    where: (t, { and, eq }) =>
      and(eq(t.orgId, orgId), eq(t.guid, guid), eq(t.isDeleted, false)),
  });
  return row ?? null;
}
