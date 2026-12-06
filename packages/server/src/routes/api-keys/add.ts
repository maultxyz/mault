import {
  API_KEYS_PER_ORG_LIMIT,
  type CreatedOrgApiKey,
} from "@magic-vault/shared";
import { and, count, eq, isNull, sql } from "drizzle-orm";
import { Hono } from "hono";
import { authQuery } from "../../db";
import { orgApiKeys } from "../../db/schema";
import { generateApiKey, toOrgApiKey } from "../../lib/api-keys";
import {
  API_ACCESS_UPGRADE_MESSAGE,
  API_KEY_MANAGER_ROLES,
  ORG_API_KEY_COLUMNS,
} from "../../lib/constants/api-keys";
import { rejectAccountChangesWhileImpersonating, requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { apiKeyInputSchema } from "./shared";
import {
  API_KEY_CREATIONS_PER_DAY,
  DAILY_CREATION_WINDOW,
} from "../../lib/constants/org-creation-limits";
import { orgCreationLimitMessage } from "../../lib/org-creation-limits";
import { orgHasFeature } from "../../lib/plan-config";

export const addApiKeyRoute = new Hono<AppEnv>().post(
  "/",
  requireAuth,
  rejectAccountChangesWhileImpersonating,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    if (!API_KEY_MANAGER_ROLES.includes(c.get("orgRole"))) {
      return c.json({
        success: false,
        message: "Only organization owners and admins can create API keys.",
      });
    }
    const input = apiKeyInputSchema.safeParse(await c.req.json());
    if (!input.success) {
      return c.json({ success: false, message: "Invalid API key." }, 400);
    }
    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      if (!(await orgHasFeature(tx, orgId, "apiAccess"))) {
        return { success: false, message: API_ACCESS_UPGRADE_MESSAGE };
      }
      const creationLimitMessage = await orgCreationLimitMessage(tx, {
        table: orgApiKeys,
        orgIdColumn: orgApiKeys.orgId,
        createdAtColumn: orgApiKeys.createdAt,
        liveRowCondition: sql`${orgApiKeys.revokedAt} IS NULL`,
        lockName: "api-keys",
        orgId,
        maxLiveRows: API_KEYS_PER_ORG_LIMIT,
        maxRowsCreatedPerWindow: API_KEY_CREATIONS_PER_DAY,
        creationWindow: DAILY_CREATION_WINDOW,
        pluralEntityName: "API keys",
      });
      const [{ value: liveKeys }] = await tx
        .select({ value: count() })
        .from(orgApiKeys)
        .where(
          and(eq(orgApiKeys.orgId, orgId), isNull(orgApiKeys.revokedAt)),
        );
      if (liveKeys >= API_KEYS_PER_ORG_LIMIT) {
        return {
          success: false,
          message: `An organization can have at most ${API_KEYS_PER_ORG_LIMIT} API keys. Revoke one first.`,
        };
      }
      if (creationLimitMessage) {
        return { success: false, message: creationLimitMessage };
      }
      const { rawKey, keyPrefix, keyHash } = generateApiKey();
      const [row] = await tx
        .insert(orgApiKeys)
        .values({
          orgId,
          name: input.data.name,
          scope: input.data.scope,
          keyPrefix,
          keyHash,
          createdBy: c.get("userId"),
        })
        .returning(ORG_API_KEY_COLUMNS);
      const data: CreatedOrgApiKey = {
        apiKey: await toOrgApiKey(row),
        rawKey,
      };
      return { success: true, data };
    });
    return c.json(result);
  },
);
