import {
  FALLBACK_PRICING_RULE_ID,
  mergeSellPriceConfigUpdate,
  PRICING_RULES_MAX,
  pricingRuleSchema,
  withPricingRuleMatchDefaults,
  type SellPriceConfig,
} from "@magic-vault/shared";
import { Hono, type Context } from "hono";
import type { Transaction } from "../../db";
import type { AuditRecorder } from "../../lib/interfaces/audit";
import { orgSettings } from "../../db/schema";
import { logActivity } from "../../lib/activity-log";
import { loadBusinessSettings } from "../../lib/business-access";
import {
  BUSINESS_FORBIDDEN_RESULT,
  BUSINESS_UPGRADE_REQUIRED_RESULT,
} from "../../lib/constants/business";
import { UUID_PATTERN } from "../../lib/constants/validation";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { isPlatformStaff, requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { businessQuery } from "./shared";

async function saveRules(
  tx: Transaction,
  audit: AuditRecorder,
  c: Context<AppEnv>,
  update: (stored: SellPriceConfig) => Partial<Pick<SellPriceConfig, "rules" | "fallbackRule">> | null,
) {
  const orgId = c.get("orgId");
  const stored = (await loadBusinessSettings(tx, orgId)).sell;
  const changes = update(stored);
  if (!changes) return { success: false, message: "Too many pricing rules." };
  const sell: SellPriceConfig = mergeSellPriceConfigUpdate(stored, changes, new Date());
  await tx
    .insert(orgSettings)
    .values({ orgId, sellConfig: sell, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: [orgSettings.orgId],
      set: { sellConfig: sell, updatedAt: new Date() },
    });
  await logActivity(audit, { action: "business.settings" });
  return { success: true, data: sell };
}

export const pricingRulesRoute = new Hono<AppEnv>()
  .put("/pricing-rules/:ruleId", requireAuth, requireOrg, async (c) => {
    const ruleId = c.req.param("ruleId");
    const parsed = pricingRuleSchema.safeParse(
      withPricingRuleMatchDefaults(await c.req.json().catch(() => null)),
    );
    if (!UUID_PATTERN.test(ruleId) || !parsed.success || parsed.data.id !== ruleId) {
      return c.json({ success: false, message: "Invalid pricing rule." }, 400);
    }
    const allowsLanguages = isFeatureEnabled("pricingRuleLanguages", {
      orgId: c.get("orgId"),
      isStaff: await isPlatformStaff(c.get("userId")),
    });
    return businessQuery(c, async (tx, access, audit) => {
      if (access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      if (!access.canManageSettings) return BUSINESS_FORBIDDEN_RESULT;
      return saveRules(tx, audit, c, ({ rules }) => {
        const storedLanguages = rules.find((entry) => entry.id === ruleId)?.match.languages ?? [];
        const rule = allowsLanguages
          ? parsed.data
          : { ...parsed.data, match: { ...parsed.data.match, languages: storedLanguages } };
        if (ruleId === FALLBACK_PRICING_RULE_ID) return { fallbackRule: rule };
        const index = rules.findIndex((entry) => entry.id === ruleId);
        if (index >= 0) return { rules: rules.map((entry, i) => (i === index ? rule : entry)) };
        return rules.length >= PRICING_RULES_MAX ? null : { rules: [...rules, rule] };
      });
    });
  })
  .delete("/pricing-rules/:ruleId", requireAuth, requireOrg, (c) => {
    const ruleId = c.req.param("ruleId");
    if (!UUID_PATTERN.test(ruleId) || ruleId === FALLBACK_PRICING_RULE_ID) {
      return c.json({ success: false, message: "Invalid pricing rule." }, 400);
    }
    return businessQuery(c, async (tx, access, audit) => {
      if (access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      if (!access.canManageSettings) return BUSINESS_FORBIDDEN_RESULT;
      return saveRules(tx, audit, c, ({ rules }) => ({ rules: rules.filter((entry) => entry.id !== ruleId) }));
    });
  });
