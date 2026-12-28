import { useTranslation } from "react-i18next";
import { AccessibilityInfo, Pressable, StyleSheet, View } from "react-native";
import Animated, { LayoutAnimationConfig } from "react-native-reanimated";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { useLayoutMotion } from "@/hooks/use-layout-motion";
import { useTheme } from "@/hooks/use-theme";
import { ROW_ENTERING, ROW_EXITING, ROW_LAYOUT } from "@/lib/constants/motion";
import { SPACING, SURFACE_RADIUS } from "@/lib/constants/theme";
import { formatDateTime } from "@/lib/dates";
import type { TrayNotificationListProps } from "@/lib/interfaces/stream";

export function TrayNotificationList({ title, action, notifications }: TrayNotificationListProps) {
  const whenMotionAllowed = useLayoutMotion();
  const { t, i18n } = useTranslation();
  const colors = useTheme();
  const severityColor = {
    info: colors.infoForeground,
    warning: colors.warningForeground,
    danger: colors.destructiveForeground,
  };
  if (notifications.length === 0) return null;
  return (
    <View style={{ gap: SPACING.sm }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: SPACING.sm }}>
        <AppText size="sm" weight="semibold" accessibilityRole="header" style={{ flex: 1 }}>
          {title}
        </AppText>
        {action}
      </View>
      <Animated.View
        layout={whenMotionAllowed(ROW_LAYOUT)}
        style={{
          overflow: "hidden",
          borderRadius: SURFACE_RADIUS,
          borderCurve: "continuous",
          backgroundColor: colors.card,
        }}
      >
        <LayoutAnimationConfig skipEntering>
          {notifications.map((notification, index) => {
            const { onPress, onDismiss } = notification;
            const details = [
              notification.detail?.replace(/\.$/, ""),
              notification.occurredAt ? formatDateTime(notification.occurredAt, i18n.language) : null,
            ]
              .filter(Boolean)
              .join(" · ");
            return (
              <Animated.View
                key={notification.id}
                entering={whenMotionAllowed(ROW_ENTERING)}
                exiting={whenMotionAllowed(ROW_EXITING)}
                layout={whenMotionAllowed(ROW_LAYOUT)}
                style={{
                  borderTopWidth: index > 0 ? StyleSheet.hairlineWidth : 0,
                  borderColor: colors.border,
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", paddingRight: onDismiss ? SPACING.sm : 0 }}>
                  <Pressable
                    accessible
                    accessibilityRole={notification.opensExternalLink ? "link" : onPress ? "button" : undefined}
                    disabled={!onPress}
                    onPress={onPress}
                    style={({ pressed }) => ({
                      flex: 1,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: SPACING.md,
                      padding: SPACING.lg,
                      backgroundColor: pressed ? colors.tonal : "transparent",
                    })}
                  >
                    <Icon
                      name={notification.icon}
                      size={18}
                      color={notification.isSuccess ? colors.successForeground : severityColor[notification.severity]}
                    />
                    <View style={{ flex: 1, gap: SPACING.xs }}>
                      <AppText size="sm">{notification.message}</AppText>
                      {details ? (
                        <AppText size="xs" tone="secondary">
                          {details}
                        </AppText>
                      ) : null}
                    </View>
                    {onPress ? <Icon name="chevron" size={16} color={colors.foregroundSecondary} /> : null}
                  </Pressable>
                  {onDismiss ? (
                    <IconButton
                      icon="close"
                      variant="plain"
                      accessibilityLabel={notification.dismissLabel ?? t("alerts.dismissed")}
                      onPress={() => {
                        onDismiss();
                        AccessibilityInfo.announceForAccessibility(t("alerts.dismissed"));
                      }}
                    />
                  ) : null}
                </View>
                {notification.actions ? (
                  <View
                    style={{
                      flexDirection: "row",
                      flexWrap: "wrap",
                      gap: SPACING.sm,
                      paddingHorizontal: SPACING.lg,
                      paddingBottom: SPACING.lg,
                    }}
                  >
                    {notification.actions}
                  </View>
                ) : null}
              </Animated.View>
            );
          })}
        </LayoutAnimationConfig>
      </Animated.View>
    </View>
  );
}
