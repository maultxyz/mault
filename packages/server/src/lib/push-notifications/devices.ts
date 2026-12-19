import type { PushDeviceRegistration, PushDeviceSettings } from "@magic-vault/shared";
import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { authQuery, db } from "../../db";
import { pushDevices } from "../../db/schema";
import type { PushDeviceRecipient } from "../interfaces/push-notifications";
import { isUnchangedPushDeviceRegistration, toPushNotificationKinds } from "./messages";

export async function registerPushDevice(
  jwtClaims: string,
  userId: string,
  registration: PushDeviceRegistration,
): Promise<PushDeviceSettings> {
  const [stored] = await db
    .select({
      userId: pushDevices.userId,
      platform: pushDevices.platform,
      locale: pushDevices.locale,
      kinds: pushDevices.kinds,
    })
    .from(pushDevices)
    .where(eq(pushDevices.token, registration.token))
    .limit(1);
  const kinds = toPushNotificationKinds(registration.kinds);
  if (isUnchangedPushDeviceRegistration(stored, userId, registration)) return { kinds };
  if (stored && stored.userId !== userId) {
    await db
      .delete(pushDevices)
      .where(and(eq(pushDevices.token, registration.token), ne(pushDevices.userId, userId)));
  }
  const [saved] = await authQuery(jwtClaims, (tx) =>
    tx
      .insert(pushDevices)
      .values({
        token: registration.token,
        userId,
        platform: registration.platform,
        locale: registration.locale,
        kinds,
      })
      .onConflictDoUpdate({
        target: pushDevices.token,
        set: {
          platform: registration.platform,
          locale: registration.locale,
          kinds,
          updatedAt: new Date(),
        },
      })
      .returning({ kinds: pushDevices.kinds }),
  );
  return { kinds: toPushNotificationKinds(saved?.kinds ?? []) };
}

export async function loadPushDeviceSettings(
  jwtClaims: string,
  userId: string,
  token: string,
): Promise<PushDeviceSettings | null> {
  const [row] = await authQuery(jwtClaims, (tx) =>
    tx
      .select({ kinds: pushDevices.kinds })
      .from(pushDevices)
      .where(and(eq(pushDevices.token, token), eq(pushDevices.userId, userId)))
      .limit(1),
  );
  return row ? { kinds: toPushNotificationKinds(row.kinds) } : null;
}

export async function unregisterPushDevice(
  jwtClaims: string,
  userId: string,
  token: string,
): Promise<void> {
  await authQuery(jwtClaims, (tx) =>
    tx
      .delete(pushDevices)
      .where(and(eq(pushDevices.token, token), eq(pushDevices.userId, userId))),
  );
}

export async function deleteUserPushDevices(userId: string): Promise<void> {
  await db.delete(pushDevices).where(eq(pushDevices.userId, userId));
}

export async function deletePushDeviceTokens(tokens: readonly string[]): Promise<void> {
  if (tokens.length === 0) return;
  await db.delete(pushDevices).where(inArray(pushDevices.token, [...tokens]));
}

export async function loadPushDevicesOfUsers(
  userIds: readonly string[],
): Promise<PushDeviceRecipient[]> {
  if (userIds.length === 0) return [];
  return db
    .select({
      token: pushDevices.token,
      userId: pushDevices.userId,
      locale: pushDevices.locale,
      kinds: pushDevices.kinds,
    })
    .from(pushDevices)
    .where(
      and(
        inArray(pushDevices.userId, [...userIds]),
        sql`cardinality(${pushDevices.kinds}) > 0`,
      ),
    );
}
