import { apiCreateCollectionBodySchema } from "@magic-vault/shared";
import type { Handler } from "hono";
import { db } from "../../db";
import { auditedApiKeyQuery } from "../../lib/audit/audited-query";
import { languagesOfGame } from "../../lib/card-match-index";
import {
  PUBLIC_API_COLLECTION_CREATION_UNAVAILABLE,
  PUBLIC_API_MATCH_LANGUAGES_UNAVAILABLE,
} from "../../lib/constants/api-keys";
import { isFeatureEnabled } from "../../lib/feature-flags";
import type { ApiKeyEnv } from "../../lib/interfaces/api-keys";
import { invalidateOrgReadCaches } from "../../lib/org-read-cache";
import { orgPlanLimit } from "../../lib/plan-config";
import {
  createPublicApiCollection,
  resolvePublicApiCollectionLanguages,
} from "../../lib/public-api/collection-writes";
import { parsePublicApiInput } from "../../lib/public-api/pagination";
import { apiError } from "../../lib/public-api/responses";
import { emitToOrg } from "../../lib/session-stream";

export const createCollectionHandler: Handler<ApiKeyEnv> = async (c) => {
  const orgId = c.get("orgId");
  const audience = { orgId, isStaff: false };
  if (!isFeatureEnabled("apiCollectionCreation", audience)) {
    return apiError(c, 403, "forbidden", PUBLIC_API_COLLECTION_CREATION_UNAVAILABLE);
  }
  const body = parsePublicApiInput(
    apiCreateCollectionBodySchema,
    await c.req.json().catch(() => null),
  );
  if (body.match_languages?.length && !isFeatureEnabled("collectionMatchLanguages", audience)) {
    return apiError(c, 400, "bad_request", PUBLIC_API_MATCH_LANGUAGES_UNAVAILABLE);
  }
  const game = await db.query.games.findFirst({
    where: (t, { and, eq }) =>
      and(eq(t.key, body.game), eq(t.isActive, true), eq(t.isDeleted, false)),
    columns: { id: true, key: true },
  });
  if (!game) {
    return apiError(c, 400, "bad_request", `game: No game found with the key "${body.game}".`);
  }
  const languages = resolvePublicApiCollectionLanguages(body, await languagesOfGame(game.key));
  const planCollectionLimit = await db.transaction((tx) => orgPlanLimit(tx, orgId, "collections"));
  const result = await auditedApiKeyQuery(c, (tx, audit) =>
    createPublicApiCollection(tx, audit, orgId, planCollectionLimit, {
      name: body.name,
      gameId: game.id,
      gameKey: game.key,
      ...languages,
    }),
  );
  if (result.status === "name_taken") {
    return apiError(c, 409, "conflict", `A collection named "${body.name}" already exists.`);
  }
  if (result.status === "limit_reached") {
    return apiError(c, 403, "forbidden", result.message);
  }
  invalidateOrgReadCaches(orgId);
  emitToOrg(orgId, "collections_changed", {});
  return c.json(result.collection);
};
