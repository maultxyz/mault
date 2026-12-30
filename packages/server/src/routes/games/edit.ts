import {
  PLATFORM_STAFF_ROLES,
  storableDeprecatedDefaultFields,
  withStoredMissingCountsAsZero,
  withStoredRuleFieldDeprecation,
} from "@magic-vault/shared";
import type { FieldMeta, GameInput } from "@magic-vault/shared";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "../../db";
import { games } from "../../db/schema";
import { applyFieldRenames, validFieldRenames } from "../../lib/field-renames";
import { publicGamesCache } from "../../lib/public-games";
import { requireAuth, requireRole, type AppEnv } from "../../middleware/auth";
import { keyIsTaken, toGame } from "./shared";
import { databaseErrorResponse } from "../../lib/database-error-response";

export const editGameRoute = new Hono<AppEnv>().put(
  "/:guid",
  requireAuth,
  requireRole(...PLATFORM_STAFF_ROLES),
  async (c) => {
    const guid = c.req.param("guid");
    const {
      key,
      name,
      fieldDefinitions,
      fieldRenames,
      apiDocsUrl,
      cardThickness,
      isActive,
      deprecatedDefaultFields,
    } = await c.req.json<Partial<GameInput>>();

    try {
      const target = await db.query.games.findFirst({
        where: (t, { eq, and }) =>
          and(eq(t.guid, guid), eq(t.isDeleted, false)),
        columns: { id: true, key: true, fieldDefinitions: true },
      });
      if (!target)
        return c.json({ success: false, message: "Game not found." }, 404);

      const updates: Partial<typeof games.$inferInsert> = {
        updatedAt: new Date(),
      };
      const newKey = key !== undefined ? key.trim() : undefined;
      if (newKey !== undefined && newKey !== target.key) {
        if (await keyIsTaken(newKey, guid)) {
          return c.json(
            {
              success: false,
              message: `A game with key "${newKey}" already exists.`,
            },
            409,
          );
        }
      }
      if (newKey !== undefined) updates.key = newKey;
      if (name !== undefined) updates.name = name.trim();
      const storedFieldDefinitions = target.fieldDefinitions as FieldMeta[];
      const renames =
        fieldDefinitions !== undefined
          ? validFieldRenames(
              fieldRenames,
              storedFieldDefinitions,
              fieldDefinitions,
            )
          : {};

      if (fieldDefinitions !== undefined)
        updates.fieldDefinitions = withStoredRuleFieldDeprecation(
          withStoredMissingCountsAsZero(
            fieldDefinitions,
            storedFieldDefinitions,
            renames,
            isFeatureEnabled("missingNumbersAsZero", { orgId: null, isStaff: true }),
          ),
          storedFieldDefinitions,
          renames,
          isFeatureEnabled("deprecatedRuleFields", { orgId: null, isStaff: true }),
        );
      if (apiDocsUrl !== undefined)
        updates.apiDocsUrl = apiDocsUrl?.trim() || null;
      if (cardThickness !== undefined) updates.cardThickness = cardThickness;
      if (isActive !== undefined) updates.isActive = isActive;
      if (
        deprecatedDefaultFields !== undefined &&
        isFeatureEnabled("deprecatedRuleFields", { orgId: null, isStaff: true })
      )
        updates.deprecatedDefaultFields = storableDeprecatedDefaultFields(deprecatedDefaultFields);

      const row = await db.transaction(async (tx) => {
        const [updated] = await tx
          .update(games)
          .set(updates)
          .where(eq(games.id, target.id))
          .returning();
        await applyFieldRenames(tx, target.id, renames);
        return updated;
      });
      publicGamesCache.invalidate();
      return c.json({ success: true, data: toGame(row) });
    } catch (err) {
      if (err instanceof Error && /unique/i.test(err.message)) {
        return c.json(
          { success: false, message: `A game with key "${key}" already exists.` },
          409,
        );
      }
      return databaseErrorResponse(c, err);
    }
  },
);
