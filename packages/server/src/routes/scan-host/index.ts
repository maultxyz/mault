import { detectsYugiohEditions, OCR_REGIONS_BY_GAME_KEY } from "@magic-vault/shared";
import type { Context } from "hono";
import { Hono } from "hono";
import { authQuery } from "../../db";
import { loadCachedCollectionScope } from "../../lib/collection-scope-read-cache";
import { MATCH_GAME_KEYS_MAX } from "../../lib/constants/card-search";
import { findBestMatchAcrossGames, tagWithGame } from "../../lib/card-search/match-games";
import { ADAPTERS_BY_GAME_KEY } from "../../lib/card-search/resolve";
import type { CollectionMatchScope } from "../../lib/interfaces/card-search";
import type {
  ScanHostApplyTargetRequest,
  ScanHostContextFeatures,
  ScanHostContextRequest,
  ScanHostGiftRevealRequest,
  ScanHostLockRequest,
  ScanHostMatchRequest,
  ScanHostOcrRequest,
} from "../../lib/interfaces/scan-host";
import { emitPiScanGiftReveal } from "../../lib/pi-scan/gift-reveal";
import { PiScanStartError } from "../../lib/pi-scan/errors";
import { loadScanHostContext } from "../../lib/scan-host/context";
import { isSorterLedsEnabledFor } from "../devices/shared";
import { isLedRulesEnabledFor, isSoundAndLightRulesEnabledFor } from "../led-rules/shared";
import { isCollectionCopyRulesEnabledFor, isSetCompletionEnabledFor } from "../collections/cards-copy-counts";
import { acquireHostScanLock, releaseHostScanLock } from "../../lib/scan-lock";
import { activateScanCollection, activateScanPreset } from "../../lib/scan-targets";
import { emitToOrg } from "../../lib/session-stream";
import { findCardBack } from "../../lib/card-backs";
import { isFeatureEnabled } from "../../lib/feature-flags";
import {
  getUserDisplayName,
  isPlatformStaff,
  markRequestAsReadOnly,
  rejectWhileImpersonating,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { PI_SCAN_PENDING_SAVE_EVENT } from "../../lib/constants/pi-scan";
import { toPendingSaveEvent } from "../../lib/scan-host/pending-save";
import { loadSets } from "../bins/shared";
import { OcrBusyError } from "../../lib/ocr";
import { attachMatchedCards, findCardMatches, findCardMatchesByOcr } from "../card/shared";
import { findGameOnlyMatch } from "../card/game-only-match";
import { loadCollections } from "../collections/shared";

function startErrorResponse(c: Context, error: unknown): Response {
  if (error instanceof PiScanStartError)
    return c.json({ success: false, message: error.message, code: error.code }, error.status);
  throw error;
}

function isKnownScope(scope: unknown): scope is CollectionMatchScope {
  if (!scope || typeof scope !== "object") return false;
  const candidate = scope as CollectionMatchScope;
  return (
    typeof candidate.gameKey === "string" &&
    candidate.gameKey in ADAPTERS_BY_GAME_KEY &&
    typeof candidate.lang === "string" &&
    typeof candidate.matchAllLanguages === "boolean" &&
    (candidate.matchLanguages === undefined || Array.isArray(candidate.matchLanguages))
  );
}

async function collectionBelongsToOrg(c: Context<AppEnv>, collectionGuid: string): Promise<boolean> {
  return (await loadCachedCollectionScope(c.get("jwtClaims"), c.get("orgId"), collectionGuid)) !== null;
}

async function scanHostContextFeatures(c: Context<AppEnv>): Promise<ScanHostContextFeatures> {
  return {
    isSorterLedsEnabled: await isSorterLedsEnabledFor(c),
    isSorterLedControlsEnabled: isFeatureEnabled("sorterLedControls", {
      orgId: c.get("orgId"),
      isStaff: await isPlatformStaff(c.get("userId")),
    }),
    isLedRulesEnabled: await isLedRulesEnabledFor(c),
    isSoundAndLightRulesEnabled: await isSoundAndLightRulesEnabledFor(c),
    isCollectionCopyRulesEnabled: await isCollectionCopyRulesEnabledFor(c),
    isSetCompletionEnabled: await isSetCompletionEnabledFor(c),
    isCardLanguageRulesEnabled: isFeatureEnabled("cardLanguageRules", {
      orgId: c.get("orgId"),
      isStaff: await isPlatformStaff(c.get("userId")),
    }),
    isFullResolutionScanPhotosEnabled: isFeatureEnabled("fullResolutionScanPhotos", {
      orgId: c.get("orgId"),
      isStaff: await isPlatformStaff(c.get("userId")),
    }),
    isScanSecondAttemptEnabled: isFeatureEnabled("scanSecondAttempt", {
      orgId: c.get("orgId"),
      isStaff: await isPlatformStaff(c.get("userId")),
    }),
    isYugiohEditionDetectionEnabled: detectsYugiohEditions({
      yugiohEditions: isFeatureEnabled("yugiohEditions", {
        orgId: c.get("orgId"),
        isStaff: await isPlatformStaff(c.get("userId")),
      }),
      yugiohEditionDetection: isFeatureEnabled("yugiohEditionDetection", {
        orgId: c.get("orgId"),
        isStaff: await isPlatformStaff(c.get("userId")),
      }),
    }),
    isOverlappingRoutesEnabled: isFeatureEnabled("overlappingRoutes", {
      orgId: c.get("orgId"),
      isStaff: await isPlatformStaff(c.get("userId")),
    }),
    isToFSensorCalibrationEnabled: isFeatureEnabled("tofSensorCalibration", {
      orgId: c.get("orgId"),
      isStaff: await isPlatformStaff(c.get("userId")),
    }),
  };
}

export const scanHostRouter = new Hono<AppEnv>()
  .use("*", requireAuth, requireOrg, rejectWhileImpersonating)
  .post("/context", markRequestAsReadOnly, async (c) => {
    const body = await c.req.json<ScanHostContextRequest>();
    const orgId = c.get("orgId");
    const features = await scanHostContextFeatures(c);
    try {
      const data = await authQuery(c.get("jwtClaims"), (tx) =>
        loadScanHostContext(tx, orgId, body.collectionGuid, body.hardwareId, features),
      );
      return c.json({ success: true, data });
    } catch (error) {
      return startErrorResponse(c, error);
    }
  })
  .post("/match", markRequestAsReadOnly, async (c) => {
    const body = await c.req.json<ScanHostMatchRequest>();
    const scopes = Array.isArray(body.scopes) ? body.scopes.filter(isKnownScope) : [];
    if (scopes.length === 0 || scopes.length > MATCH_GAME_KEYS_MAX + 1 || !Array.isArray(body.embeddings?.embedding))
      return c.json({ success: false, message: "Invalid match request." }, 400);
    const cardBack = await findCardBack({
      gameKeys: scopes.map((matchScope) => matchScope.gameKey),
      lang: body.gameOnly ? null : scopes[0].lang,
      embedding: body.embeddings.embedding,
      includesEmbedding: false,
      audience: {
        orgId: c.get("orgId"),
        isStaff: await isPlatformStaff(c.get("userId")),
      },
    });
    if (cardBack) return c.json({ success: true, data: cardBack });
    if (body.gameOnly) {
      return c.json({
        success: true,
        data: await findGameOnlyMatch(
          scopes.map((matchScope) => matchScope.gameKey),
          body.embeddings,
        ),
      });
    }
    const playPokemonStamp = body.playPokemonStamp ?? null;
    const { result: nearest, scope } = await findBestMatchAcrossGames(scopes, (matchScope) =>
      findCardMatches({
        ...matchScope,
        embeddings: body.embeddings,
        preferredSetCodes: body.preferredSetCodes ?? [],
        skipsUnloadedIndex: matchScope.gameKey !== body.primaryGameKey,
        printingMarkGrids: matchScope.gameKey === body.primaryGameKey ? body.printingMarkGrids : null,
        printedLanguageCode: matchScope.gameKey === body.primaryGameKey ? body.printedLanguageCode : null,
        playPokemonStamp: matchScope.gameKey === body.primaryGameKey ? playPokemonStamp : null,
      }),
    );
    const attached = await attachMatchedCards(nearest, scope.gameKey, scope.lang);
    return c.json({ success: true, data: scopes.length > 1 ? tagWithGame(attached, scope.gameKey) : attached });
  })
  .post("/ocr", markRequestAsReadOnly, async (c) => {
    const body = await c.req.json<ScanHostOcrRequest>();
    if (!isKnownScope(body.scope) || !Array.isArray(body.embedding) || typeof body.imageBase64 !== "string")
      return c.json({ success: false, message: "Invalid text search request." }, 400);
    const regions = OCR_REGIONS_BY_GAME_KEY[body.scope.gameKey] ?? [];
    if (regions.length === 0) return c.json({ success: true, data: null });
    const result = await findCardMatchesByOcr(Buffer.from(body.imageBase64, "base64"), regions, {
      ...body.scope,
      embeddings: { embedding: body.embedding },
      preferredSetCodes: body.preferredSetCodes ?? [],
      refusesWhenOcrIsBusy: true,
      printingMarkGrids: body.printingMarkGrids,
      printedLanguageCode: body.printedLanguageCode,
      playPokemonStamp: body.playPokemonStamp,
    }).catch((error: unknown) => {
      if (error instanceof OcrBusyError) return null;
      throw error;
    });
    if (!result) return c.json({ success: true, data: null });
    const attached = await attachMatchedCards(result, body.scope.gameKey, body.scope.lang);
    const data = body.tagsGame ? tagWithGame(attached, body.scope.gameKey) : attached;
    return c.json({ success: true, data: { ...data, ocr: result.ocr ?? null } });
  })
  .post("/targets", markRequestAsReadOnly, async (c) => {
    const orgId = c.get("orgId");
    const data = await authQuery(c.get("jwtClaims"), async (tx) => ({
      collections: (await loadCollections(tx, orgId)).data ?? [],
      presets: (await loadSets(tx, orgId)).data ?? [],
    }));
    return c.json({ success: true, data });
  })
  .post("/apply-target", async (c) => {
    const body = await c.req.json<ScanHostApplyTargetRequest>();
    const orgId = c.get("orgId");
    const features = await scanHostContextFeatures(c);
    try {
      const data = await authQuery(c.get("jwtClaims"), async (tx) => {
        if (body.presetGuid && !(await activateScanPreset(tx, orgId, body.presetGuid)))
          throw new PiScanStartError("Preset not found.", "invalid", 400);
        if (body.activatesCollection && !(await activateScanCollection(tx, orgId, body.collectionGuid)))
          throw new PiScanStartError("Collection not found.", "invalid", 400);
        return loadScanHostContext(tx, orgId, body.collectionGuid, body.hardwareId, features);
      });
      if (body.activatesCollection) emitToOrg(orgId, "collections_changed", { guid: body.collectionGuid });
      return c.json({ success: true, data });
    } catch (error) {
      return startErrorResponse(c, error);
    }
  })
  .post("/lock", markRequestAsReadOnly, async (c) => {
    const body = await c.req.json<ScanHostLockRequest>();
    if (typeof body.collectionGuid !== "string" || !(await collectionBelongsToOrg(c, body.collectionGuid)))
      return c.json({ success: false, message: "That collection was not found." }, 404);
    const userId = c.get("userId");
    const lock = acquireHostScanLock(body.collectionGuid, userId, c.get("orgId"), await getUserDisplayName(userId));
    if (!lock.ok)
      return c.json({ success: false, message: "Another org member is currently scanning into this collection." }, 409);
    return c.json({ success: true });
  })
  .post("/unlock", markRequestAsReadOnly, async (c) => {
    const body = await c.req.json<ScanHostLockRequest>();
    if (typeof body.collectionGuid === "string") releaseHostScanLock(body.collectionGuid, c.get("userId"));
    return c.json({ success: true });
  })
  .post("/pending-save", markRequestAsReadOnly, async (c) => {
    const orgId = c.get("orgId");
    const pendingSave = toPendingSaveEvent(await c.req.json().catch(() => null), orgId);
    if (!pendingSave || !(await collectionBelongsToOrg(c, pendingSave.collectionGuid)))
      return c.json({ success: false, message: "Invalid pending save." }, 400);
    emitToOrg(orgId, PI_SCAN_PENDING_SAVE_EVENT, pendingSave);
    return c.json({ success: true });
  })
  .post("/gift-reveal", markRequestAsReadOnly, async (c) => {
    const body = await c.req.json<ScanHostGiftRevealRequest>();
    if (typeof body.collectionGuid !== "string" || !(await collectionBelongsToOrg(c, body.collectionGuid)))
      return c.json({ success: false, message: "That collection was not found." }, 404);
    await emitPiScanGiftReveal(c.get("orgId"), body.collectionGuid, body.record);
    return c.json({ success: true });
  });
