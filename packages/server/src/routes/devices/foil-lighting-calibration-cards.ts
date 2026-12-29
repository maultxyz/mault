import {
  FOIL_LIGHTING_CALIBRATION_MAX_CARDS_PER_SORTER,
  foilLightingGameKeySchema,
  newFoilLightingCalibrationCardSchema,
  type FoilLightingCalibrationCard,
} from "@magic-vault/shared";
import { and, asc, count, eq, isNull } from "drizzle-orm";
import { Hono, type Context } from "hono";
import { createMiddleware } from "hono/factory";
import { authQuery } from "../../db";
import { foilLightingCalibrationCards } from "../../db/schema";
import { auditedQuery } from "../../lib/audit/audited-query";
import { CONFIG_AUDIT_ACTIONS } from "../../lib/constants/audit";
import { CALIBRATION_DEVICE_NOT_FOUND } from "../../lib/constants/foil-lighting-calibration";
import { getDeviceByGuid } from "../../lib/devices";
import {
  rejectWhileImpersonating,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { loadDeviceFieldFlags } from "./shared";

const requireFoilLightingCalibration = createMiddleware<AppEnv>(async (c, next) => {
  const { isFoilLightingCalibrationEnabled, isFoilLightingCalibrationByGameEnabled } =
    await loadDeviceFieldFlags(c);
  const gameKey = calibrationGameKeyOf(c);
  if (
    !isFoilLightingCalibrationEnabled ||
    (gameKey !== null && !isFoilLightingCalibrationByGameEnabled)
  ) {
    return c.json({ success: false, message: "Not found." }, 404);
  }
  if (gameKey !== null && !foilLightingGameKeySchema.safeParse(gameKey).success) {
    return c.json({ success: false, message: "Invalid game." }, 400);
  }
  await next();
});

function calibrationGameKeyOf(c: Context<AppEnv>): string | null {
  return c.req.query("gameKey") ?? null;
}

function isCalibrationGameSql(gameKey: string | null) {
  return gameKey === null
    ? isNull(foilLightingCalibrationCards.gameKey)
    : eq(foilLightingCalibrationCards.gameKey, gameKey);
}

function toCalibrationCard(
  row: typeof foilLightingCalibrationCards.$inferSelect,
): FoilLightingCalibrationCard[] {
  const parsed = newFoilLightingCalibrationCardSchema.safeParse({
    cardNumber: row.cardNumber,
    isFoil: row.isFoil,
    thumbnailUrl: row.thumbnailUrl,
    colorShiftMapUrl: row.colorShiftMapUrl,
    profilesByCameraExposure: row.profilesByCameraExposure,
  });
  if (!parsed.success) return [];
  return [
    {
      guid: row.guid,
      gameKey: row.gameKey,
      cardNumber: row.cardNumber,
      isFoil: row.isFoil,
      isRemoved: row.isRemoved,
      thumbnailUrl: row.thumbnailUrl,
      colorShiftMapUrl: row.colorShiftMapUrl,
      profilesByCameraExposure: parsed.data.profilesByCameraExposure,
    },
  ];
}

export const foilLightingCalibrationCardsRouter = new Hono<AppEnv>()
  .use("*", requireAuth, requireOrg, requireFoilLightingCalibration)
  .get("/", async (c) => {
    const orgId = c.get("orgId");
    const deviceGuid = c.req.param("guid") as string;
    const { isFoilLightingCalibrationByGameEnabled } = await loadDeviceFieldFlags(c);
    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      const device = await getDeviceByGuid(tx, orgId, deviceGuid);
      if (!device) return CALIBRATION_DEVICE_NOT_FOUND;
      const rows = await tx
        .select()
        .from(foilLightingCalibrationCards)
        .where(
          and(
            eq(foilLightingCalibrationCards.orgId, orgId),
            eq(foilLightingCalibrationCards.deviceId, device.id),
            isFoilLightingCalibrationByGameEnabled
              ? undefined
              : isCalibrationGameSql(null),
          ),
        )
        .orderBy(asc(foilLightingCalibrationCards.id));
      return {
        success: true,
        message: "Loaded calibration cards.",
        data: rows.flatMap(toCalibrationCard),
      };
    });
    return c.json(result);
  })
  .post("/", rejectWhileImpersonating, async (c) => {
    const orgId = c.get("orgId");
    const deviceGuid = c.req.param("guid") as string;
    const card = newFoilLightingCalibrationCardSchema.safeParse(
      await c.req.json().catch(() => null),
    );
    if (!card.success) {
      return c.json({ success: false, message: "Invalid calibration card." }, 400);
    }
    const {
      cardNumber,
      isFoil,
      thumbnailUrl,
      colorShiftMapUrl,
      profilesByCameraExposure,
    } = card.data;
    const result = await auditedQuery(c, async (tx, audit) => {
      const device = await getDeviceByGuid(tx, orgId, deviceGuid);
      if (!device) return CALIBRATION_DEVICE_NOT_FOUND;
      const [kept] = await tx
        .select({ cardCount: count() })
        .from(foilLightingCalibrationCards)
        .where(
          and(
            eq(foilLightingCalibrationCards.orgId, orgId),
            eq(foilLightingCalibrationCards.deviceId, device.id),
          ),
        );
      if (kept.cardCount >= FOIL_LIGHTING_CALIBRATION_MAX_CARDS_PER_SORTER) {
        return {
          success: false,
          message: `A sorter keeps at most ${FOIL_LIGHTING_CALIBRATION_MAX_CARDS_PER_SORTER} calibration cards.`,
        };
      }
      const [row] = await tx
        .insert(foilLightingCalibrationCards)
        .values({
          orgId,
          deviceId: device.id,
          gameKey: calibrationGameKeyOf(c),
          cardNumber,
          isFoil,
          thumbnailUrl,
          colorShiftMapUrl,
          profilesByCameraExposure,
        })
        .returning();
      await audit.record({
        entityType: "foilColorShiftCalibration",
        entityId: device.id,
        action: CONFIG_AUDIT_ACTIONS.foilColorShiftCalibration.cardAdded,
        after: { cardNumber, isFoil, gameKey: calibrationGameKeyOf(c) },
      });
      return {
        success: true,
        message: "Saved calibration card.",
        data: toCalibrationCard(row)[0],
      };
    });
    return c.json(result);
  })
  .put("/:cardGuid{[0-9a-fA-F-]{36}}", rejectWhileImpersonating, async (c) => {
    const orgId = c.get("orgId");
    const deviceGuid = c.req.param("guid") as string;
    const cardGuid = c.req.param("cardGuid");
    const body = await c.req
      .json<{ isRemoved?: unknown }>()
      .catch(() => null);
    const isRemoved = body?.isRemoved;
    if (typeof isRemoved !== "boolean") {
      return c.json({ success: false, message: "isRemoved must be true or false." }, 400);
    }
    const result = await auditedQuery(c, async (tx, audit) => {
      const device = await getDeviceByGuid(tx, orgId, deviceGuid);
      if (!device) return CALIBRATION_DEVICE_NOT_FOUND;
      const [row] = await tx
        .update(foilLightingCalibrationCards)
        .set({ isRemoved })
        .where(
          and(
            eq(foilLightingCalibrationCards.orgId, orgId),
            eq(foilLightingCalibrationCards.deviceId, device.id),
            eq(foilLightingCalibrationCards.guid, cardGuid),
          ),
        )
        .returning({
          cardNumber: foilLightingCalibrationCards.cardNumber,
          isFoil: foilLightingCalibrationCards.isFoil,
        });
      if (!row) return { success: false, message: "Calibration card not found." };
      await audit.record({
        entityType: "foilColorShiftCalibration",
        entityId: device.id,
        action: isRemoved
          ? CONFIG_AUDIT_ACTIONS.foilColorShiftCalibration.cardRemoved
          : CONFIG_AUDIT_ACTIONS.foilColorShiftCalibration.cardRestored,
        after: row,
      });
      return { success: true, message: "Saved calibration card." };
    });
    return c.json(result);
  })
  .delete("/", rejectWhileImpersonating, async (c) => {
    const orgId = c.get("orgId");
    const deviceGuid = c.req.param("guid") as string;
    const result = await auditedQuery(c, async (tx, audit) => {
      const device = await getDeviceByGuid(tx, orgId, deviceGuid);
      if (!device) return CALIBRATION_DEVICE_NOT_FOUND;
      const deletedCards = await tx
        .delete(foilLightingCalibrationCards)
        .where(
          and(
            eq(foilLightingCalibrationCards.orgId, orgId),
            eq(foilLightingCalibrationCards.deviceId, device.id),
            isCalibrationGameSql(calibrationGameKeyOf(c)),
          ),
        )
        .returning({ id: foilLightingCalibrationCards.id });
      if (deletedCards.length > 0) {
        await audit.record({
          entityType: "foilColorShiftCalibration",
          entityId: device.id,
          action: CONFIG_AUDIT_ACTIONS.foilColorShiftCalibration.cleared,
          before: { cardCount: deletedCards.length, gameKey: calibrationGameKeyOf(c) },
        });
      }
      return { success: true, message: "Deleted calibration cards." };
    });
    return c.json(result);
  });
