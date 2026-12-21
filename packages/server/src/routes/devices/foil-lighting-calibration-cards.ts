import {
  FOIL_LIGHTING_CALIBRATION_MAX_CARDS_PER_SORTER,
  newFoilLightingCalibrationCardSchema,
  type FoilLightingCalibrationCard,
} from "@magic-vault/shared";
import { and, asc, count, eq } from "drizzle-orm";
import { Hono } from "hono";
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
  const { isFoilLightingCalibrationEnabled } = await loadDeviceFieldFlags(c);
  if (!isFoilLightingCalibrationEnabled) {
    return c.json({ success: false, message: "Not found." }, 404);
  }
  await next();
});

function toCalibrationCard(
  row: typeof foilLightingCalibrationCards.$inferSelect,
): FoilLightingCalibrationCard[] {
  const parsed = newFoilLightingCalibrationCardSchema.safeParse({
    cardNumber: row.cardNumber,
    isFoil: row.isFoil,
    thumbnailUrl: row.thumbnailUrl,
    profilesByCameraExposure: row.profilesByCameraExposure,
  });
  if (!parsed.success) return [];
  return [
    {
      guid: row.guid,
      cardNumber: row.cardNumber,
      isFoil: row.isFoil,
      isRemoved: row.isRemoved,
      thumbnailUrl: row.thumbnailUrl,
      profilesByCameraExposure: parsed.data.profilesByCameraExposure,
    },
  ];
}

export const foilLightingCalibrationCardsRouter = new Hono<AppEnv>()
  .use("*", requireAuth, requireOrg, requireFoilLightingCalibration)
  .get("/", async (c) => {
    const orgId = c.get("orgId");
    const deviceGuid = c.req.param("guid") as string;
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
    const { cardNumber, isFoil, thumbnailUrl, profilesByCameraExposure } =
      card.data;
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
          cardNumber,
          isFoil,
          thumbnailUrl,
          profilesByCameraExposure,
        })
        .returning();
      await audit.record({
        entityType: "foilColorShiftCalibration",
        entityId: device.id,
        action: CONFIG_AUDIT_ACTIONS.foilColorShiftCalibration.cardAdded,
        after: { cardNumber, isFoil },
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
          ),
        )
        .returning({ id: foilLightingCalibrationCards.id });
      if (deletedCards.length > 0) {
        await audit.record({
          entityType: "foilColorShiftCalibration",
          entityId: device.id,
          action: CONFIG_AUDIT_ACTIONS.foilColorShiftCalibration.cleared,
          before: { cardCount: deletedCards.length },
        });
      }
      return { success: true, message: "Deleted calibration cards." };
    });
    return c.json(result);
  });
