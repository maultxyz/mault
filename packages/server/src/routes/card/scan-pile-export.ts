import {
  customExportTemplateGuid,
  SCAN_PILE_EXPORT_PATH,
  scanPileCsvExportRequestSchema,
  type FieldMeta,
  type Result,
  type ScanPileExportFile,
} from "@magic-vault/shared";
import { Hono } from "hono";
import { authQuery } from "../../db";
import { buildCardExport } from "../../lib/card-export";
import { FULL_CARD_LIST_QUEUE_FULL_MESSAGE } from "../../lib/constants/org-request-queues";
import { isCsvExportTemplatesEnabledFor, loadCsvExportTemplateForFormat } from "../../lib/csv-export-templates";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { cardExportQueue } from "../../lib/org-request-queue";
import { loadOrgPricing } from "../../lib/price-source";
import { loadScanPileExportCards } from "../../lib/scan-pile-export";
import {
  isPlatformStaff,
  markRequestAsReadOnly,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";

export const scanPileExportRoute = new Hono<AppEnv>().post(
  SCAN_PILE_EXPORT_PATH,
  requireAuth,
  requireOrg,
  markRequestAsReadOnly,
  async (c) => {
    const input = scanPileCsvExportRequestSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) {
      return c.json<Result<ScanPileExportFile>>({ success: false, message: "Invalid export request." }, 400);
    }
    const orgId = c.get("orgId");
    const isStaff = await isPlatformStaff(c.get("userId"));
    if (!isFeatureEnabled("scanPileExport", { orgId, isStaff })) {
      return c.json<Result<ScanPileExportFile>>({ success: false, message: "Pile export isn't available." }, 404);
    }
    const { format, combineDuplicates, includesUnmatchedCards, cards: pileCards } = input.data;
    const loadsCustomTemplate =
      customExportTemplateGuid(format) !== null && isCsvExportTemplatesEnabledFor(orgId, isStaff);
    const queuedExport = cardExportQueue.tryRun(orgId, async () => {
      const { cards, missingCardCount } = await loadScanPileExportCards(pileCards);
      if (cards.length === 0) {
        return { success: false as const, message: "These cards aren't in the catalog anymore." };
      }
      const gameKeys = [...new Set(pileCards.map((card) => card.gameKey))];
      const { customTemplate, game, pricing } = await authQuery(c.get("jwtClaims"), async (tx) => ({
        customTemplate: loadsCustomTemplate ? await loadCsvExportTemplateForFormat(tx, orgId, format) : null,
        game:
          gameKeys.length === 1
            ? await tx.query.games.findFirst({
                where: (t, { and, eq }) => and(eq(t.key, gameKeys[0]), eq(t.isDeleted, false)),
                columns: { key: true, name: true, fieldDefinitions: true },
              })
            : undefined,
        pricing: await loadOrgPricing(tx, orgId),
      }));
      const exported = await buildCardExport({
        format,
        customTemplate,
        combineDuplicates,
        includesUnmatchedCards,
        cards,
        gameKeys,
        game: game
          ? {
              key: game.key,
              name: game.name,
              fieldDefinitions: (game.fieldDefinitions as FieldMeta[] | null) ?? [],
            }
          : null,
        exportName: "pile",
        pricing,
      });
      return exported.success ? { ...exported, missingCardCount } : exported;
    });
    if (!queuedExport) {
      return c.json<Result<ScanPileExportFile>>({ success: false, message: FULL_CARD_LIST_QUEUE_FULL_MESSAGE }, 429);
    }
    const exported = await queuedExport;
    if (!exported.success) return c.json<Result<ScanPileExportFile>>(exported, 400);
    return c.json<Result<ScanPileExportFile>>({
      success: true,
      message: "Pile exported.",
      data: {
        csv: exported.csv,
        unmatchedCards: exported.unmatchedCards ?? [],
        missingCardCount: exported.missingCardCount,
      },
    });
  },
);
