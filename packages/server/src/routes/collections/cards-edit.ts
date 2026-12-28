import {
  correctedScanFoilType,
  isCardCondition,
  isCardLanguage,
  isCardmarketCondition,
  pickedCardLanguage,
  resolveCardConditionWrite,
  toCardCondition,
  toCardmarketCondition,
  tokenBackOf,
  type CardCondition,
  type PlayingCardWithDistance,
} from "@magic-vault/shared";
import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { auditedQuery } from "../../lib/audit/audited-query";
import { withCardAudit } from "../../lib/audit/card-changes";
import { logActivity } from "../../lib/activity-log";
import { collectionCards } from "../../db/schema";
import { priceUnpricedCardsSoon } from "../../lib/new-card-pricing";
import { markScanCorrected } from "../../lib/scan-stats";
import { emitToSession } from "../../lib/session-stream";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { toScannedCard } from "./shared";
import { requestAcceptsCardmarketConditions } from "../../lib/condition-scale";
import { databaseErrorResponse } from "../../lib/database-error-response";
import { findFoilPrintings } from "../../lib/card-search/foil-printing";
import { findLanguagePrinting } from "../../lib/card-search/language-printing";
import { resolveGameKeyAndLang } from "../../lib/card-search/resolve";
import { applyStoredPricesToScans, loadStoredScanPrices } from "../../lib/card-search/card-prices";
import { hydrateSavedCards, toSavedCardSnapshots } from "../../lib/saved-cards";

export const editCollectionCardRoute = new Hono<AppEnv>().put(
  "/:guid/cards/:scanId",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const { guid, scanId } = c.req.param();
    const {
      card,
      binNumber,
      isFoil,
      foilType,
      stamp,
      condition,
      cardmarketCondition,
      language,
      confirmed,
      reviewed,
    } = await c.req.json<{
      confirmed?: boolean;
      reviewed?: boolean;
      card?: PlayingCardWithDistance;
      binNumber?: number;
      isFoil?: boolean;
      foilType?: string | null;
      stamp?: string | null;
      condition?: CardCondition;
      cardmarketCondition?: string | null;
      language?: string;
    }>();
    const acceptsCardmarketConditions = await requestAcceptsCardmarketConditions(c);
    if (
      (condition !== undefined && !isCardCondition(condition)) ||
      (acceptsCardmarketConditions && cardmarketCondition != null && !isCardmarketCondition(cardmarketCondition))
    ) {
      return c.json({ success: false, message: "Invalid condition." }, 400);
    }
    if (language !== undefined && !isCardLanguage(language)) {
      return c.json({ success: false, message: "Invalid language." }, 400);
    }
    const savedCardScope = await resolveGameKeyAndLang(c.get("jwtClaims"), guid);
    const foilPrintingScope =
      card === undefined && foilType !== undefined ? savedCardScope : null;
    try {
      const result = await auditedQuery(c, async (tx, audit) => {
        const existing = await tx.query.collectionCards.findFirst({
          where: (t, { eq, and }) => and(eq(t.guid, scanId), eq(t.orgId, orgId)),
          columns: {
            id: true,
            scannedAt: true,
            card: true,
            binNumber: true,
            binEmptiedAt: true,
            locationId: true,
            isFoil: true,
            foilType: true,
            stamp: true,
            condition: true,
            cardmarketCondition: true,
            language: true,
            isCorrected: true,
            lowConfidenceMatch: true,
            routeReason: true,
            isReviewed: true,
            isAutoReviewed: true,
          },
        });
        if (!existing) return { success: false, message: "Card not found." };

        const scope = {
          gameKey: savedCardScope?.gameKey ?? null,
          lang: savedCardScope?.lang ?? "en",
        };
        const [hydratedCard] = await hydrateSavedCards(
          [{ ...scope, card: existing.card as PlayingCardWithDistance }],
          { includeRaw: true },
        );
        const [{ card: existingCard }] = await applyStoredPricesToScans(
          scope,
          [
            {
              card: hydratedCard,
              stamp: (stamp !== undefined ? stamp : existing.stamp) ?? undefined,
            },
          ],
          await loadStoredScanPrices(tx, scope.gameKey, scope.lang, [{ card: hydratedCard }]),
        );
        const foilPrinting =
          foilPrintingScope && foilType !== undefined
            ? (
                await findFoilPrintings(
                  tx,
                  foilPrintingScope.gameKey,
                  [existingCard],
                  foilType,
                )
              )[0]
            : null;
        const languagePrinting =
          card === undefined && language !== undefined && scope.gameKey
            ? await findLanguagePrinting(
                tx,
                scope.gameKey,
                foilPrinting ?? existingCard,
                existingCard.lang ?? scope.lang,
                language,
              )
            : null;
        const swappedPrinting = languagePrinting ?? foilPrinting;

        const updates: Partial<typeof collectionCards.$inferInsert> = {};
        if (swappedPrinting) {
          updates.card = (await toSavedCardSnapshots(scope, swappedPrinting, null)).card;
          updates.cardId = swappedPrinting.id;
        }
        if (card !== undefined) {
          updates.card = (await toSavedCardSnapshots(scope, card, null)).card;
          updates.cardId = card.id;
          if (binNumber !== undefined) updates.binNumber = binNumber;
          updates.isCorrected = true;
        } else if (binNumber !== undefined) {
          updates.binNumber = binNumber;
        }
        if (confirmed) updates.isCorrected = true;
        const movesToOtherBin =
          binNumber !== undefined && binNumber !== existing.binNumber;
        if (movesToOtherBin) {
          updates.routeReason = null;
          if (existing.locationId === null) updates.binEmptiedAt = null;
        }
        const resolvesReview =
          card !== undefined || !!confirmed || !!reviewed || !!tokenBackOf(existingCard, stamp);
        if (resolvesReview) {
          updates.isReviewed = true;
          updates.isAutoReviewed = false;
          updates.lowConfidenceMatch = false;
        }
        const correctedFoilType =
          card !== undefined && isFoil === undefined && foilType === undefined
            ? correctedScanFoilType(card, existing, scope.gameKey)
            : undefined;
        if (correctedFoilType !== undefined) {
          updates.isFoil = correctedFoilType !== null;
          updates.foilType = correctedFoilType;
        }
        if (isFoil !== undefined) updates.isFoil = isFoil;
        if (foilType !== undefined) updates.foilType = foilType;
        const newCard = card ?? swappedPrinting;
        const losesTokenBack =
          !!newCard &&
          !!tokenBackOf(existingCard, existing.stamp) &&
          !tokenBackOf(newCard, existing.stamp);
        if (stamp !== undefined) updates.stamp = stamp;
        else if (losesTokenBack) updates.stamp = null;
        const conditionWrite = resolveCardConditionWrite(
          { condition, cardmarketCondition },
          { condition: toCardCondition(existing.condition), cardmarketCondition: toCardmarketCondition(existing.cardmarketCondition) },
          acceptsCardmarketConditions,
        );
        if (conditionWrite) {
          updates.condition = conditionWrite.condition;
          updates.cardmarketCondition = conditionWrite.cardmarketCondition;
        }
        if (language !== undefined) updates.language = language;
        else if (card !== undefined) updates.language = pickedCardLanguage(card);

        await withCardAudit(tx, audit, [existing.id], () =>
          tx
            .update(collectionCards)
            .set(updates)
            .where(eq(collectionCards.id, existing.id)),
        );
        if (card !== undefined) {
          await logActivity(audit, {
            action: "card.corrected",
            summary: card.name,
            details: {
              scanId,
              collectionGuid: guid,
              from: (existing.card as PlayingCardWithDistance).name,
              to: card.name,
            },
          });
        }

        return {
          success: true,
          data: toScannedCard({
            guid: scanId,
            card: card ?? swappedPrinting ?? existingCard,
            scannedAt: existing.scannedAt,
            binNumber: binNumber !== undefined ? binNumber : existing.binNumber,
            isBinEmptied:
              updates.binEmptiedAt === undefined && existing.binEmptiedAt != null,
            isFoil: updates.isFoil ?? existing.isFoil,
            foilType: updates.foilType !== undefined ? updates.foilType : existing.foilType,
            stamp: updates.stamp !== undefined ? updates.stamp : existing.stamp,
            condition: conditionWrite?.condition ?? existing.condition,
            cardmarketCondition: conditionWrite ? conditionWrite.cardmarketCondition : existing.cardmarketCondition,
            language:
              language ??
              (card !== undefined ? pickedCardLanguage(card) : existing.language),
            isCorrected:
              card !== undefined || confirmed ? true : existing.isCorrected,
            lowConfidenceMatch: resolvesReview ? false : existing.lowConfidenceMatch,
            routeReason: movesToOtherBin ? null : existing.routeReason,
            isReviewed: resolvesReview ? true : existing.isReviewed,
            isAutoReviewed: resolvesReview ? false : existing.isAutoReviewed,
          }),
        };
      });
      if (result.success) {
        if (card !== undefined) void markScanCorrected(scanId);
        emitToSession(orgId, guid, "card_updated", result.data);
        priceUnpricedCardsSoon(orgId);
      }
      return c.json(result);
    } catch (err) {
      emitToSession(orgId, guid, "scan_error", {
        message: "Failed to update card.",
        timestamp: Date.now(),
      });
      return databaseErrorResponse(c, err);
    }
  },
);
