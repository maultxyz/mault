import type { LedRule, LedRulesImportPlan } from "./interfaces/led-rules.interface";
import { ledRulesExportSchema, type LedRulesExport } from "./schemas/led-rules-export.schema";

export const LED_RULES_EXPORT_FORMAT_VERSION = 1;

export function buildLedRulesExport(rules: LedRule[], gameKey: string | null): LedRulesExport {
  return {
    formatVersion: LED_RULES_EXPORT_FORMAT_VERSION,
    gameKey,
    rules: rules
      .filter((rule) => rule.steps.length > 0 && (rule.trigger === "event" || gameKey !== null))
      .map((rule) => ({
        name: rule.name,
        isEnabled: rule.isEnabled,
        trigger: rule.trigger,
        event: rule.trigger === "event" ? rule.event : null,
        rules: rule.trigger === "card" ? rule.rules : null,
        steps: rule.steps,
      })),
  };
}

export function serializeLedRulesExport(data: LedRulesExport): string {
  return JSON.stringify(data, null, 2);
}

export function ledRulesExportFilename(data: LedRulesExport): string {
  return data.gameKey
    ? `magic-vault-light-rules-${data.gameKey.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.json`
    : "magic-vault-light-rules.json";
}

export function parseLedRulesExport(text: string): LedRulesExport {
  return ledRulesExportSchema.parse(JSON.parse(text));
}

export function planLedRulesImport(
  data: LedRulesExport,
  gameKey: string | null,
  gameGuid: string | null,
): LedRulesImportPlan {
  const takesCardRules = !!gameGuid && !!gameKey && data.gameKey === gameKey;
  const imported = data.rules.filter((rule) => rule.trigger === "event" || takesCardRules);
  return {
    inputs: imported.map((rule) => ({
      name: rule.name,
      isEnabled: rule.isEnabled,
      trigger: rule.trigger,
      gameGuid: rule.trigger === "card" ? gameGuid : null,
      event: rule.trigger === "event" ? rule.event : null,
      rules: rule.trigger === "card" ? rule.rules : null,
      steps: rule.steps,
    })),
    skippedCardRuleCount: data.rules.length - imported.length,
  };
}
