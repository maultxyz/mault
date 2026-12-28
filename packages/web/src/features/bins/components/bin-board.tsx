import { Callout } from "@/components/callout";
import { Badge } from "@/components/ui/badge";
import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { useRulePreview } from "@/features/bins/api/use-rule-preview";
import { isClaimedOverflowBin } from "@/features/bins/lib/bin-drafts";
import { formatRuleGroupSentence } from "@/features/bins/lib/rule-format";
import { ruleWarningText } from "@/features/bins/lib/rule-warning-text";
import type { BinBoardProps } from "@/lib/interfaces/bins";
import {
  findRuleWarnings,
  isPickListBin,
  type BinConfig,
} from "@magic-vault/shared";
import { IconAlertTriangle, IconChevronRight } from "@tabler/icons-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

export function BinBoard({ onOpenBin }: BinBoardProps) {
  const { t } = useTranslation("bins");
  const { draftConfigs, setSelectedBin, ruleFieldDefinitions } = useBinConfigs();
  const preview = useRulePreview();
  const warnings = useMemo(() => findRuleWarnings(draftConfigs), [draftConfigs]);
  const warnedBins = useMemo(
    () => new Set(warnings.map((warning) => warning.binNumber)),
    [warnings],
  );
  const showsCounts = preview.cards.length > 0;

  const describe = (config: BinConfig) => {
    if (config.isDisabled) return t("ruleBuilder.flow.off");
    if (isPickListBin(config)) return t("ruleBuilder.flow.pickList");
    if (isClaimedOverflowBin(draftConfigs, config.binNumber)) {
      return t("ruleBuilder.flow.overflow");
    }
    const hasRules = config.rules.conditions.length > 0;
    const sentence = hasRules
      ? formatRuleGroupSentence(config.rules, ruleFieldDefinitions, t)
      : null;
    if (config.isCatchAll) {
      return sentence
        ? `${t("ruleBuilder.flow.everythingElseWhen")} ${sentence}`
        : t("ruleBuilder.everythingElse");
    }
    return sentence ?? t("ruleBuilder.flow.nothing");
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-foreground/70">{t("ruleBuilder.flow.mobileHint")}</p>
      {warnings.length > 0 && (
        <Callout
          variant="warning"
          icon={IconAlertTriangle}
          title={t("ruleBuilder.warnings.title")}
        >
          <ul className="flex list-disc flex-col gap-0.5 pl-4">
            {warnings.map((warning) => (
              <li key={`${warning.kind}-${warning.binNumber}`}>
                {ruleWarningText(warning, t)}
              </li>
            ))}
          </ul>
        </Callout>
      )}
      <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-card border bg-card">
        {draftConfigs.map((config) => (
          <li key={config.binNumber}>
            <button
              type="button"
              className="flex w-full items-center gap-3 px-3 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
              onClick={() => {
                setSelectedBin(config.binNumber);
                onOpenBin(config.binNumber);
              }}
            >
              <span className="w-12 shrink-0 font-heading text-sm font-semibold tabular-nums">
                {t("binLabel", { number: config.binNumber })}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-sm wrap-break-word">{describe(config)}</span>
                {showsCounts && !config.isDisabled && (
                  <span className="text-xs text-foreground/70">
                    {t("ruleBuilder.preview.tileCount", {
                      count: preview.countByBin.get(config.binNumber) ?? 0,
                    })}
                  </span>
                )}
              </span>
              {warnedBins.has(config.binNumber) && (
                <Badge variant="warning">
                  <IconAlertTriangle aria-hidden />
                  {t("ruleBuilder.warnings.badge")}
                </Badge>
              )}
              <IconChevronRight aria-hidden className="size-4 text-foreground/70" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
