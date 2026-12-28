import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { SectionHeader } from "@/components/ui/section-header";
import { SPACING } from "@/lib/constants/theme";
import type { StatsHighlightsProps } from "@/lib/interfaces/stats";

export function StatsHighlights({ insights, heading }: StatsHighlightsProps) {
  const { t } = useTranslation();
  if (insights.length === 0) return null;

  return (
    <View style={{ gap: SPACING.sm }}>
      <SectionHeader title={heading ?? t("stats.highlights.title")} />
      <ListGroup>
        {insights.map((insight) => (
          <ListRow
            key={insight.key}
            icon={insight.icon}
            title={insight.title}
            titleNumberOfLines={2}
            subtitle={insight.detail}
            subtitleNumberOfLines={3}
            onPress={insight.onPress}
          />
        ))}
      </ListGroup>
    </View>
  );
}
