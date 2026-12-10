import { PLATFORM_STAFF_ROLES } from "@magic-vault/shared";
import { and, eq } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "../../db";
import { games } from "../../db/schema";
import {
  buildStoredCardBack,
  invalidateCardBackReferences,
  toGameCardBack,
} from "../../lib/card-backs";
import { CARD_BACK_UPLOAD_MAX_BYTES } from "../../lib/constants/card-backs";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { requireAuth, requireRole, type AppEnv } from "../../middleware/auth";

const liveGameWithGuid = (guid: string) =>
  and(eq(games.guid, guid), eq(games.isDeleted, false));

export const gameCardBackRoute = new Hono<AppEnv>()
  .use("/:guid/card-back", async (c, next) => {
    if (!isFeatureEnabled("cardBackDetection", { orgId: null, isStaff: true }))
      return c.json({ success: false, message: "Not found." }, 404);
    await next();
  })
  .get(
    "/:guid/card-back",
    requireAuth,
    requireRole(...PLATFORM_STAFF_ROLES),
    async (c) => {
      const [row] = await db
        .select({
          cardBackImage: games.cardBackImage,
          cardBackEmbeddingVersion: games.cardBackEmbeddingVersion,
        })
        .from(games)
        .where(liveGameWithGuid(c.req.param("guid")));
      if (!row)
        return c.json({ success: false, message: "Game not found." }, 404);
      return c.json({ success: true, data: toGameCardBack(row) });
    },
  )
  .post(
    "/:guid/card-back",
    requireAuth,
    requireRole(...PLATFORM_STAFF_ROLES),
    async (c) => {
      const body = await c.req.parseBody();
      const file = body["image"];
      if (!file || typeof file === "string" || !file.type.startsWith("image/"))
        return c.json({ success: false, message: "No image provided." }, 400);
      if (file.size > CARD_BACK_UPLOAD_MAX_BYTES)
        return c.json({ success: false, message: "The image is too large." }, 400);
      const stored = await buildStoredCardBack(
        Buffer.from(await file.arrayBuffer()),
      );
      const [row] = await db
        .update(games)
        .set({ ...stored, updatedAt: new Date() })
        .where(liveGameWithGuid(c.req.param("guid")))
        .returning({
          cardBackImage: games.cardBackImage,
          cardBackEmbeddingVersion: games.cardBackEmbeddingVersion,
        });
      if (!row)
        return c.json({ success: false, message: "Game not found." }, 404);
      invalidateCardBackReferences();
      return c.json({ success: true, data: toGameCardBack(row) });
    },
  )
  .delete(
    "/:guid/card-back",
    requireAuth,
    requireRole(...PLATFORM_STAFF_ROLES),
    async (c) => {
      const [row] = await db
        .update(games)
        .set({
          cardBackEmbedding: null,
          cardBackRotatedEmbedding: null,
          cardBackEmbeddingVersion: null,
          cardBackImage: null,
          updatedAt: new Date(),
        })
        .where(liveGameWithGuid(c.req.param("guid")))
        .returning({
          cardBackImage: games.cardBackImage,
          cardBackEmbeddingVersion: games.cardBackEmbeddingVersion,
        });
      if (!row)
        return c.json({ success: false, message: "Game not found." }, 404);
      invalidateCardBackReferences();
      return c.json({ success: true, data: toGameCardBack(row) });
    },
  );
