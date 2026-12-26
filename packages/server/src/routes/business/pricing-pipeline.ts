import {
  BUSINESS_LIST_SEARCH_MAX_LENGTH,
  heldPricesRequestSchema,
  PRICING_ATTENTION_VIEWS,
  pricingAttentionViewSchema,
  pricingPipelineRequestSchema,
  type PricingInventorySummary,
  type PricingTestCards,
  type ResolvedHeldPrices,
} from "@magic-vault/shared";
import { Hono, type Context } from "hono";
import type { Transaction } from "../../db";
import { afterTransactionCommit } from "../../db/after-commit";
import { BUSINESS_FORBIDDEN_RESULT, BUSINESS_UPGRADE_REQUIRED_RESULT } from "../../lib/constants/business";
import {
  PRICING_PIPELINE_DISABLED_MESSAGE,
  PRICING_PIPELINE_INVALID_MESSAGE,
} from "../../lib/constants/reprice";
import { isFeatureEnabled } from "../../lib/feature-flags";
import type { AuditRecorder } from "../../lib/interfaces/audit";
import { sendPricesAfterRepriceInBackground } from "../../lib/marketplace-auto-price-updates";
import {
  loadPricingAttentionCounts,
  loadPricingAttentionPage,
  resolveHeldPrices,
} from "../../lib/pricing-attention";
import {
  loadPricingInventorySummary,
  loadPricingPipeline,
  loadPricingTestCards,
} from "../../lib/pricing-pipeline";
import {
  isPlatformStaff,
  markRequestAsReadOnly,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { businessQuery, notFound, readJson } from "./shared";

async function arePriceApprovalsEnabled(c: Context<AppEnv>): Promise<boolean> {
  return isFeatureEnabled("priceChangeApprovals", {
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  });
}

async function answerForManagers(c: Context<AppEnv>, load: (tx: Transaction, audit: AuditRecorder) => Promise<unknown>) {
  const isEnabled = isFeatureEnabled("pricingPipeline", {
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  });
  if (!isEnabled) return c.json(notFound(PRICING_PIPELINE_DISABLED_MESSAGE));
  return businessQuery(c, async (tx, access, audit) => {
    if (access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
    if (!access.canManageSettings) return BUSINESS_FORBIDDEN_RESULT;
    return { success: true, data: await load(tx, audit) };
  });
}

export const pricingPipelineRoute = new Hono<AppEnv>()
  .get("/pricing-pipeline/cards", requireAuth, requireOrg, (c) =>
    answerForManagers(c, async (tx): Promise<PricingTestCards> => ({
      cards: await loadPricingTestCards(tx, c.get("orgId"), {
        search: (c.req.query("search") ?? "").trim().slice(0, BUSINESS_LIST_SEARCH_MAX_LENGTH),
        ruleId: c.req.query("ruleId") || null,
      }),
    })),
  )
  .get("/pricing-pipeline/summary", requireAuth, requireOrg, async (c) => {
    const showsAttention = await arePriceApprovalsEnabled(c);
    return answerForManagers(c, async (tx): Promise<PricingInventorySummary> => ({
      ...(await loadPricingInventorySummary(tx, c.get("orgId"))),
      ...(showsAttention
        ? { attention: await loadPricingAttentionCounts(tx, c.get("orgId"), PRICING_ATTENTION_VIEWS) }
        : {}),
    }));
  })
  .get("/pricing-pipeline/attention", requireAuth, requireOrg, async (c) => {
    if (!(await arePriceApprovalsEnabled(c))) return c.json(notFound(PRICING_PIPELINE_DISABLED_MESSAGE));
    const view = pricingAttentionViewSchema.safeParse(c.req.query("view"));
    if (!view.success) return c.json({ success: false, message: PRICING_PIPELINE_INVALID_MESSAGE }, 400);
    const page = Math.max(Number.parseInt(c.req.query("page") ?? "", 10) || 1, 1);
    const search = (c.req.query("search") ?? "").trim().slice(0, BUSINESS_LIST_SEARCH_MAX_LENGTH);
    return answerForManagers(c, (tx) => loadPricingAttentionPage(tx, c.get("orgId"), view.data, page, search));
  })
  .post("/pricing-pipeline/held", requireAuth, requireOrg, async (c) => {
    if (!(await arePriceApprovalsEnabled(c))) return c.json(notFound(PRICING_PIPELINE_DISABLED_MESSAGE));
    const parsed = heldPricesRequestSchema.safeParse(await readJson(c));
    if (!parsed.success) return c.json({ success: false, message: PRICING_PIPELINE_INVALID_MESSAGE }, 400);
    const orgId = c.get("orgId");
    return answerForManagers(c, async (tx, audit): Promise<ResolvedHeldPrices> => {
      const resolvedCount = await resolveHeldPrices(tx, audit, orgId, parsed.data);
      if (resolvedCount > 0 && parsed.data.decision === "approve") {
        afterTransactionCommit(tx, () => sendPricesAfterRepriceInBackground(orgId));
      }
      return { resolvedCount };
    });
  })
  .post("/pricing-pipeline", requireAuth, requireOrg, markRequestAsReadOnly, async (c) => {
    const parsed = pricingPipelineRequestSchema.safeParse(await readJson(c));
    if (!parsed.success) {
      return c.json({ success: false, message: PRICING_PIPELINE_INVALID_MESSAGE }, 400);
    }
    return answerForManagers(c, (tx) => loadPricingPipeline(tx, c.get("orgId"), parsed.data));
  });
