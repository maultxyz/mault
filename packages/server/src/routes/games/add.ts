import {
  PLATFORM_STAFF_ROLES,
  storableDeprecatedDefaultFields,
  withStoredMissingCountsAsZero,
  withStoredRuleFieldDeprecation,
} from "@magic-vault/shared";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { Hono } from "hono";
import { db } from "../../db";
import { games } from "../../db/schema";
import { publicGamesCache } from "../../lib/public-games";
import { requireAuth, requireRole, type AppEnv } from "../../middleware/auth";
import { keyIsTaken, toGame } from "./shared";
import type { GameInput } from "@magic-vault/shared";
import { databaseErrorResponse } from "../../lib/database-error-response";

export const addGameRoute = new Hono<AppEnv>().post(
  "/",
  requireAuth,
  requireRole(...PLATFORM_STAFF_ROLES),
  async (c) => {
    const {
      key,
      name,
      fieldDefinitions,
      apiDocsUrl,
      cardThickness,
      isActive,
      deprecatedDefaultFields,
    } = await c.req.json<GameInput>();

    if (!key?.trim() || !name?.trim()) {
      return c.json(
        { success: false, message: "key and name are required." },
        400,
      );
    }

    const trimmedKey = key.trim();

    try {
      if (await keyIsTaken(trimmedKey)) {
        return c.json(
          {
            success: false,
            message: `A game with key "${trimmedKey}" already exists.`,
          },
          409,
        );
      }

      const [row] = await db
        .insert(games)
        .values({
          key: trimmedKey,
          name: name.trim(),
          fieldDefinitions: withStoredRuleFieldDeprecation(
            withStoredMissingCountsAsZero(
              fieldDefinitions,
              [],
              {},
              isFeatureEnabled("missingNumbersAsZero", { orgId: null, isStaff: true }),
            ),
            [],
            {},
            isFeatureEnabled("deprecatedRuleFields", { orgId: null, isStaff: true }),
          ),
          apiDocsUrl: apiDocsUrl?.trim() || null,
          cardThickness: cardThickness ?? null,
          isActive: isActive ?? true,
          deprecatedDefaultFields: isFeatureEnabled("deprecatedRuleFields", { orgId: null, isStaff: true })
            ? storableDeprecatedDefaultFields(deprecatedDefaultFields)
            : [],
        })
        .returning();

      publicGamesCache.invalidate();
      return c.json({ success: true, data: toGame(row) });
    } catch (err) {
      if (err instanceof Error && /unique/i.test(err.message)) {
        return c.json(
          {
            success: false,
            message: `A game with key "${trimmedKey}" already exists.`,
          },
          409,
        );
      }
      return databaseErrorResponse(c, err);
    }
  },
);
