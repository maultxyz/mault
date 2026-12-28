import { binLevelStatus } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Sheet } from "@/components/ui/sheet";
import { Surface } from "@/components/ui/surface";
import { useTheme } from "@/hooks/use-theme";
import { SPACING } from "@/lib/constants/theme";
import type { ScanBinsSheetProps } from "@/lib/interfaces/scanner";

export function ScanBinsSheet({ visible, levels, onEmptyBin, onClose }: ScanBinsSheetProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t("scan.bins.title")}
      description={t("scan.bins.description")}
      contentContainerStyle={{ gap: SPACING.sm }}
    >
      {levels.map((level) => {
        const status = binLevelStatus(level);
        const name = t("scan.panel.bin", { number: level.binNumber });
        const amount =
          level.capacity != null
            ? t("scan.bins.countOfCapacity", { count: level.count, capacity: level.capacity })
            : t("scan.bins.count", { count: level.count });
        const statusText = status === "normal" ? null : t(`scan.bins.${status}`);
        return (
          <Surface key={level.binNumber} style={{ gap: SPACING.sm }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
              <View
                accessible
                accessibilityLabel={[name, amount, statusText].filter(Boolean).join(", ")}
                style={{ flex: 1, minWidth: 0, gap: 2 }}
              >
                <AppText weight="semibold">{name}</AppText>
                <AppText size="sm" tone="secondary" style={{ fontVariant: ["tabular-nums"] }}>
                  {amount}
                </AppText>
                {statusText ? (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
                    <Icon name="warning" size={14} color={colors.warningForeground} />
                    <AppText size="sm" weight="medium" style={{ color: colors.warningForeground }}>
                      {statusText}
                    </AppText>
                  </View>
                ) : null}
              </View>
              {level.count > 0 ? (
                <Button
                  size="sm"
                  variant="secondary"
                  label={t("scan.bins.empty")}
                  accessibilityLabel={t("scan.bins.emptyBin", { number: level.binNumber })}
                  onPress={() => onEmptyBin(level.binNumber)}
                />
              ) : null}
            </View>
            {level.capacity != null ? (
              <View style={{ flexDirection: "row" }}>
                <ProgressBar fraction={level.percent / 100} />
              </View>
            ) : null}
          </Surface>
        );
      })}
    </Sheet>
  );
}
