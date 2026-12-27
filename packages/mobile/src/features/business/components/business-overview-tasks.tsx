import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { IconBadge } from "@/components/ui/icon-badge";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { SectionHeader } from "@/components/ui/section-header";
import { BUSINESS_TASK_ICONS } from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";
import { LIST_ROW_ICON_SIZE } from "@/lib/constants/ui";
import type { BusinessOverviewTasksProps } from "@/lib/interfaces/business";

export function BusinessOverviewTasks({ tasks, onOpenTask }: BusinessOverviewTasksProps) {
  const { t, i18n } = useTranslation();
  return (
    <View style={{ gap: SPACING.sm }}>
      <SectionHeader title={t("business.overview.todo.heading")} />
      <ListGroup>
        {tasks.length > 0 ? (
          tasks.map(({ key, count }) => (
            <ListRow
              key={key}
              leading={<IconBadge name={BUSINESS_TASK_ICONS[key]} tone="attention" size={LIST_ROW_ICON_SIZE} />}
              title={t(`business.overview.todo.tasks.${key}`, {
                count,
                formattedCount: count.toLocaleString(i18n.language),
              })}
              titleNumberOfLines={2}
              onPress={() => onOpenTask(key)}
            />
          ))
        ) : (
          <ListRow
            leading={<IconBadge name="check" tone="success" size={LIST_ROW_ICON_SIZE} />}
            title={t("business.overview.todo.allClear")}
          />
        )}
      </ListGroup>
    </View>
  );
}
