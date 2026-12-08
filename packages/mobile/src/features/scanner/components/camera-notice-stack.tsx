import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { useTheme } from "@/hooks/use-theme";
import { CAMERA_CONTROL_SIZE, CAMERA_NOTICE_STACK_VISIBLE_LIMIT } from "@/lib/constants/scanner";
import { SPACING } from "@/lib/constants/theme";
import { CAMERA_TEXT_SHADOW, PRESSED_OPACITY } from "@/lib/constants/ui";
import type { CameraNoticeStackProps } from "@/lib/interfaces/scanner";

export function CameraNoticeStack({ notices }: CameraNoticeStackProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const [isExpanded, setIsExpanded] = useState(false);
  if (notices.length === 0) return null;
  const hiddenCount = Math.max(0, notices.length - CAMERA_NOTICE_STACK_VISIBLE_LIMIT);
  const visibleNotices = isExpanded ? notices : notices.slice(0, CAMERA_NOTICE_STACK_VISIBLE_LIMIT);
  return (
    <View pointerEvents="box-none" style={{ gap: SPACING.sm }}>
      {visibleNotices.map((notice) => (
        <View key={notice.key} pointerEvents="box-none">
          {notice.element}
        </View>
      ))}
      {hiddenCount > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: isExpanded }}
          accessibilityLabel={isExpanded ? t("scan.notices.showFewer") : t("scan.notices.more", { count: hiddenCount })}
          onPress={() => setIsExpanded((expanded) => !expanded)}
          style={({ pressed }) => ({
            minHeight: CAMERA_CONTROL_SIZE,
            justifyContent: "center",
            alignSelf: "flex-start",
            opacity: pressed ? PRESSED_OPACITY : 1,
          })}
        >
          <AppText size="xs" weight="semibold" style={[{ color: colors.onCamera }, CAMERA_TEXT_SHADOW]}>
            {isExpanded ? t("scan.notices.showFewer") : t("scan.notices.more", { count: hiddenCount })}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}
