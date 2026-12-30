import { bulkJobsPercent } from "@magic-vault/shared";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { Icon } from "@/components/ui/icon";
import { useBackgroundTasks } from "@/features/bulk-jobs/api/use-background-tasks";
import { useTheme } from "@/hooks/use-theme";
import { BACKGROUND_TASKS_PATHNAME } from "@/lib/constants/bulk-jobs";
import { CONTROL_RADIUS, RADIUS } from "@/lib/constants/theme";
import { MIN_TOUCH_TARGET, TOP_BAR_PROGRESS_WIDTH, TOP_BAR_SWITCHER_HEIGHT } from "@/lib/constants/ui";

export function BackgroundTasksTopBarButton() {
  const { t } = useTranslation();
  const colors = useTheme();
  const { jobs } = useBackgroundTasks();
  const percent = bulkJobsPercent(jobs);
  const stoppedCount = jobs.filter((job) => job.hasFailed).length;
  const runningCount = jobs.length - stoppedCount;
  const hasStopped = stoppedCount > 0;
  const label = [
    t("bulkJobs.page.title"),
    runningCount > 0
      ? t("bulkJobs.page.statusCount", { status: t("bulkJobs.page.status.running"), total: runningCount })
      : null,
    percent !== null ? `${percent}%` : null,
    hasStopped
      ? t("bulkJobs.page.statusCount", { status: t("bulkJobs.page.status.stopped"), total: stoppedCount })
      : null,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={(MIN_TOUCH_TARGET - TOP_BAR_SWITCHER_HEIGHT) / 2}
      onPress={() => router.push(BACKGROUND_TASKS_PATHNAME)}
      style={({ pressed }) => ({
        width: TOP_BAR_SWITCHER_HEIGHT,
        height: TOP_BAR_SWITCHER_HEIGHT,
        borderRadius: CONTROL_RADIUS,
        alignItems: "center",
        justifyContent: "center",
        gap: 3,
        backgroundColor: pressed ? colors.tonal : "transparent",
      })}
    >
      <Icon
        name={hasStopped ? "warning" : "clock"}
        size={percent === null ? 20 : 18}
        color={hasStopped ? colors.destructiveForeground : colors.foreground}
      />
      {percent !== null ? (
        <View
          pointerEvents="none"
          style={{
            width: TOP_BAR_PROGRESS_WIDTH,
            height: 3,
            borderRadius: RADIUS.full,
            backgroundColor: colors.tonalPressed,
            overflow: "hidden",
          }}
        >
          <View style={{ width: `${percent}%`, height: "100%", backgroundColor: colors.primary }} />
        </View>
      ) : null}
    </Pressable>
  );
}
