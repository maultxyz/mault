import { router, useGlobalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { getInitials } from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { InitialBadge } from "@/components/ui/initial-badge";
import { OptionSheet } from "@/components/ui/option-sheet";
import { Icon } from "@/components/ui/icon";
import { BrandIcon } from "@/components/ui/brand-icon";
import { useMobileAccountToolsEnabled } from "@/features/org/api/use-mobile-account-tools-enabled";
import { useTrayNotifications } from "@/features/stream/api/use-tray-notifications";
import { AlertsSheet } from "@/features/stream/components/alerts-sheet";
import { useQueuedOperationsEnabled } from "@/features/bulk-jobs/api/use-queued-operations-enabled";
import { BackgroundTasksTopBarButton } from "@/features/bulk-jobs/components/background-tasks-top-bar-button";
import { BACKGROUND_TASKS_PATHNAME } from "@/lib/constants/bulk-jobs";
import { useSession } from "@/lib/auth/session";
import { ValidateMatchesTopBarButton } from "@/features/match-validations/components/validate-matches-top-bar-button";
import { useMatchValidationsEnabled } from "@/features/match-validations/api/use-match-validations-enabled";
import { OpenIntakeTopBarChip } from "@/features/business/components/open-intake-top-bar-chip";
import { PlanPreviewTopBarChip } from "@/features/admin/components/plan-preview-top-bar-chip";
import { useActiveOrg, useSwitchOrg } from "@/hooks/use-org";
import { useTheme } from "@/hooks/use-theme";
import { ALERT_BADGE_MAX } from "@/lib/constants/stream";
import { CONTROL_RADIUS, RADIUS, SPACING } from "@/lib/constants/theme";
import {
  COUNT_BADGE_LINE_HEIGHT,
  COUNT_BADGE_MIN_SIZE,
  TOP_BAR_BRAND_ICON_SIZE,
  TOP_BAR_HEIGHT,
  MIN_TOUCH_TARGET,
  TOP_BAR_SWITCHER_HEIGHT,
  TOP_BAR_AVATAR_SIZE,
  PRESSED_OPACITY,
} from "@/lib/constants/ui";
import { OPEN_NOTIFICATIONS_LINK_PARAM } from "@/lib/constants/widgets";
import type { AppTopBarProps, AppTopBarSheet } from "@/lib/interfaces/ui";

export function AppTopBar({ opensNotificationsFromWidgetLink = false, showsMenuButton = false }: AppTopBarProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const org = useActiveOrg();
  const showsMatchValidations = useMatchValidationsEnabled();
  const showsBackgroundTasks = useQueuedOperationsEnabled();
  const { user, organizations } = useSession();
  const switchOrg = useSwitchOrg();
  const canCreateOrganization = useMobileAccountToolsEnabled();
  const canSwitchOrganization = organizations.length > 1 || canCreateOrganization;
  const [openSheet, setOpenSheet] = useState<AppTopBarSheet | null>(null);
  const closeSheet = () => setOpenSheet(null);
  const notifications = useTrayNotifications(closeSheet);
  const notificationCount = notifications.count;
  const openNotificationsFromLink = useGlobalSearchParams()[OPEN_NOTIFICATIONS_LINK_PARAM];

  useEffect(() => {
    if (!opensNotificationsFromWidgetLink || !openNotificationsFromLink) return;
    setOpenSheet("alerts");
    router.setParams({ [OPEN_NOTIFICATIONS_LINK_PARAM]: undefined });
  }, [opensNotificationsFromWidgetLink, openNotificationsFromLink]);

  return (
    <View
      style={{
        height: TOP_BAR_HEIGHT,
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.sm,
        paddingHorizontal: SPACING.md,
      }}
    >
      <BrandIcon size={TOP_BAR_BRAND_ICON_SIZE} color={colors.foreground} />
      <View style={{ flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
        {org && canSwitchOrganization ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("topBar.switchOrganizationFrom", { name: org.name })}
            hitSlop={(MIN_TOUCH_TARGET - TOP_BAR_SWITCHER_HEIGHT) / 2}
            onPress={() => setOpenSheet("organizations")}
            style={({ pressed }) => ({
              flexShrink: 1,
              flexDirection: "row",
              alignItems: "center",
              gap: 2,
              height: TOP_BAR_SWITCHER_HEIGHT,
              paddingHorizontal: SPACING.sm,
              marginLeft: -SPACING.sm,
              borderRadius: CONTROL_RADIUS,
              backgroundColor: pressed ? colors.tonal : "transparent",
            })}
          >
            <AppText weight="semibold" numberOfLines={1} style={{ flexShrink: 1 }}>
              {org.name}
            </AppText>
            <Icon name="selector" size={16} color={colors.foregroundSecondary} />
          </Pressable>
        ) : org ? (
          <AppText weight="semibold" numberOfLines={1} style={{ flexShrink: 1 }}>
            {org.name}
          </AppText>
        ) : null}
      </View>
      <OpenIntakeTopBarChip />
      <PlanPreviewTopBarChip />
      {showsMatchValidations ? <ValidateMatchesTopBarButton /> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={notificationCount > 0 ? `${t("alerts.title")}, ${notificationCount}` : t("alerts.title")}
        hitSlop={(MIN_TOUCH_TARGET - TOP_BAR_SWITCHER_HEIGHT) / 2}
        onPress={() => setOpenSheet("alerts")}
        style={({ pressed }) => ({
          width: TOP_BAR_SWITCHER_HEIGHT,
          height: TOP_BAR_SWITCHER_HEIGHT,
          borderRadius: CONTROL_RADIUS,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: pressed ? colors.tonal : "transparent",
        })}
      >
        <Icon name="bell" size={20} color={colors.foreground} />
        {notificationCount > 0 ? (
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              top: -2,
              right: -2,
              minWidth: COUNT_BADGE_MIN_SIZE,
              minHeight: COUNT_BADGE_MIN_SIZE,
              paddingHorizontal: 3,
              borderRadius: RADIUS.full,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: colors.destructiveStrong,
              borderWidth: 2,
              borderColor: colors.background,
            }}
          >
            <AppText size="2xs" weight="semibold" style={{ color: colors.onStatusStrong, lineHeight: COUNT_BADGE_LINE_HEIGHT }}>
              {notificationCount > ALERT_BADGE_MAX ? `${ALERT_BADGE_MAX}+` : String(notificationCount)}
            </AppText>
          </View>
        ) : null}
      </Pressable>
      {showsBackgroundTasks ? <BackgroundTasksTopBarButton /> : null}
      {showsMenuButton ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("topBar.openMenu")}
          hitSlop={(MIN_TOUCH_TARGET - TOP_BAR_SWITCHER_HEIGHT) / 2}
          onPress={() => router.push("/menu")}
          style={({ pressed }) => ({
            width: TOP_BAR_SWITCHER_HEIGHT,
            height: TOP_BAR_SWITCHER_HEIGHT,
            alignItems: "center",
            justifyContent: "center",
            opacity: pressed ? PRESSED_OPACITY : 1,
          })}
        >
          <InitialBadge initials={getInitials(user?.name ?? user?.email)} tone="solid" size={TOP_BAR_AVATAR_SIZE} />
        </Pressable>
      ) : null}
      <OptionSheet
        visible={openSheet === "organizations"}
        title={t("topBar.switchOrganization")}
        options={organizations.map((organization) => ({
          value: organization.id,
          label: organization.name,
          description: t(`account.roles.${organization.role}`, { defaultValue: organization.role }),
        }))}
        selected={org ? [org.id] : []}
        onSelect={(organizationId) => {
          closeSheet();
          if (organizationId !== org?.id) switchOrg(organizationId);
        }}
        onClose={closeSheet}
        footer={
          canCreateOrganization ? (
            <Button
              variant="secondary"
              icon="plus"
              label={t("home.organizationNew.title")}
              onPress={() => {
                closeSheet();
                router.push("/organization-new");
              }}
            />
          ) : undefined
        }
      />
      <AlertsSheet
        visible={openSheet === "alerts"}
        notifications={notifications}
        onOpenBackgroundTasks={
          notifications.hasBackgroundJobs
            ? () => {
                closeSheet();
                router.push(BACKGROUND_TASKS_PATHNAME);
              }
            : null
        }
        onClose={closeSheet}
      />
    </View>
  );
}
