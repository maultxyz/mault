import { useTranslation } from "react-i18next";
import { View } from "react-native";
import {
  binCheckOrder,
  binsOutsideCheckOrder,
  firstBinFreeForNewRule,
  type BinCheckStep,
  type BinConfig,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { SectionHeader } from "@/components/ui/section-header";
import { summarizeRulesPlainly } from "@/features/rules/lib/rules";
import { SPACING } from "@/lib/constants/theme";
import type { RuleListSectionProps } from "@/lib/interfaces/rules";

export function RuleListSection({ bins, fieldDefinitions, warnings, onOpenBin }: RuleListSectionProps) {
  const { t } = useTranslation();
  const steps = binCheckOrder(bins);
  const unusedBins = binsOutsideCheckOrder(bins);
  const freeBin = firstBinFreeForNewRule(bins);
  const warnedBins = new Set(warnings.map((warning) => warning.binNumber));
  const binByNumber = new Map(bins.map((bin) => [bin.binNumber, bin]));

  const stepText = (step: BinCheckStep, bin: BinConfig) => {
    if (step.kind === "pickList") return t("rules.builder.list.pickListRule");
    if (step.kind === "lowMatch") return t("rules.builder.list.lowMatchRule", { percent: bin.lowMatchPercent });
    if (step.kind === "everythingElse") return t("rules.builder.list.everythingElse");
    return summarizeRulesPlainly(bin.rules, fieldDefinitions, t);
  };

  return (
    <View style={{ gap: SPACING.md }}>
      <View style={{ gap: SPACING.sm }}>
        <View style={{ gap: 2 }}>
          <SectionHeader title={t("rules.builder.list.title")} />
          <AppText size="xs" tone="secondary">
            {t("rules.builder.list.hint")}
          </AppText>
        </View>
        {steps.length === 0 ? (
          <AppText size="sm" tone="secondary">
            {t("rules.builder.list.empty")}
          </AppText>
        ) : (
          <ListGroup>
            {steps.map((step, index) => {
              const bin = binByNumber.get(step.binNumber);
              if (!bin) return null;
              const rule = stepText(step, bin);
              const binLabel = t("rules.bin", { number: step.binNumber });
              const notes = [
                step.kind === "first" ? t("rules.builder.list.checkedFirst") : null,
                step.kind !== "lowMatch" && warnedBins.has(step.binNumber)
                  ? t("rules.builder.list.needsAttention")
                  : null,
              ].filter(Boolean);
              return (
                <ListRow
                  key={`${step.kind}-${step.binNumber}`}
                  title={step.kind === "everythingElse" ? rule : `${index + 1}. ${rule}`}
                  subtitle={notes.length > 0 ? notes.join(" · ") : undefined}
                  subtitleNumberOfLines={0}
                  value={binLabel}
                  valueAccessibilityLabel={t("rules.builder.list.rowLabel", { rule, bin: binLabel })}
                  onPress={() => onOpenBin(step.binNumber)}
                />
              );
            })}
          </ListGroup>
        )}
        <Button
          variant="secondary"
          label={t("rules.builder.list.addRule")}
          disabled={!freeBin}
          onPress={() => freeBin && onOpenBin(freeBin.binNumber)}
        />
        {!freeBin ? (
          <AppText size="xs" tone="secondary">
            {t("rules.builder.list.noFreeBin")}
          </AppText>
        ) : null}
      </View>
      {unusedBins.length > 0 ? (
        <View style={{ gap: SPACING.sm }}>
          <View style={{ gap: 2 }}>
            <SectionHeader title={t("rules.builder.list.unusedTitle")} />
            <AppText size="xs" tone="secondary">
              {t("rules.builder.list.unusedHint")}
            </AppText>
          </View>
          <ListGroup>
            {unusedBins.map((bin) => (
              <ListRow
                key={bin.binNumber}
                title={
                  bin.isDisabled
                    ? t("rules.builder.list.binOff", { number: bin.binNumber })
                    : t("rules.bin", { number: bin.binNumber })
                }
                onPress={() => onOpenBin(bin.binNumber)}
              />
            ))}
          </ListGroup>
        </View>
      ) : null}
    </View>
  );
}
