import { BUSINESS_OVERVIEW_SALES_DAYS, type BusinessStageFact } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { IconBadge } from "@/components/ui/icon-badge";
import { SectionHeader } from "@/components/ui/section-header";
import { Surface } from "@/components/ui/surface";
import { useCompactCount } from "@/hooks/use-compact-count";
import { useTheme } from "@/hooks/use-theme";
import {
  BUSINESS_STAGE_CONNECTOR_GAP,
  BUSINESS_STAGE_ICONS,
  BUSINESS_STAGE_ROW_HEIGHT,
} from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";
import { ICON_BADGE_SIZE } from "@/lib/constants/ui";
import type { BusinessOverviewStagesProps } from "@/lib/interfaces/business";

export function BusinessOverviewStages({ stages, summaries, onOpenView }: BusinessOverviewStagesProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const compactCount = useCompactCount();
  const factLabel = ({ key, count }: BusinessStageFact) =>
    t(`business.overview.flow.facts.${key}`, { count, days: BUSINESS_OVERVIEW_SALES_DAYS });
  return (
    <View style={{ gap: SPACING.sm }}>
      <SectionHeader title={t("business.overview.flow.heading")} />
      <Surface padded={false} style={{ paddingVertical: SPACING.xs }}>
        {stages.map(({ stage, views }, index) => {
          const { total, facts } = summaries[stage];
          const [leadFact, ...otherFacts] = facts;
          const count = leadFact ? compactCount(leadFact.count) : null;
          const label = leadFact
            ? factLabel(leadFact)
            : t(total === null ? `business.overview.flow.about.${stage}` : "business.overview.flow.nothingWaiting");
          const otherFactsText = otherFacts
            .map((fact) => `${compactCount(fact.count).value} ${factLabel(fact)}`)
            .join(" · ");
          const otherFactsSpoken = otherFacts.map((fact) => `${compactCount(fact.count).exactValue} ${factLabel(fact)}`);
          const name = t(`business.stages.${stage}`);
          return (
            <Pressable
              key={stage}
              accessibilityRole="button"
              accessibilityLabel={[name, [count?.exactValue, label].filter(Boolean).join(" "), ...otherFactsSpoken].join(", ")}
              onPress={() => onOpenView(views[0])}
              style={({ pressed }) => ({
                minHeight: BUSINESS_STAGE_ROW_HEIGHT,
                flexDirection: "row",
                alignItems: "center",
                gap: SPACING.md,
                paddingHorizontal: SPACING.lg,
                backgroundColor: pressed ? colors.tonal : "transparent",
              })}
            >
              <View style={{ alignSelf: "stretch", width: ICON_BADGE_SIZE, alignItems: "center" }}>
                <View
                  style={{
                    flex: 1,
                    width: 1,
                    marginBottom: BUSINESS_STAGE_CONNECTOR_GAP,
                    backgroundColor: index > 0 ? colors.border : "transparent",
                  }}
                />
                <IconBadge name={BUSINESS_STAGE_ICONS[stage]} tone={leadFact ? "primary" : "neutral"} />
                <View
                  style={{
                    flex: 1,
                    width: 1,
                    marginTop: BUSINESS_STAGE_CONNECTOR_GAP,
                    backgroundColor: index < stages.length - 1 ? colors.border : "transparent",
                  }}
                />
              </View>
              <View style={{ flex: 1, gap: SPACING.xs, paddingVertical: SPACING.sm }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.md }}>
                  <AppText weight="medium">{name}</AppText>
                  <AppText size="sm" tone="secondary" style={{ flex: 1, textAlign: "right" }}>
                    {count ? <AppText size="sm" weight="semibold">{`${count.value} `}</AppText> : null}
                    {label}
                  </AppText>
                </View>
                {otherFactsText ? (
                  <AppText size="xs" tone="secondary">
                    {otherFactsText}
                  </AppText>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </Surface>
    </View>
  );
}
