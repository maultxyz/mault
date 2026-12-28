import { getInitials } from "@magic-vault/shared";
import { useQueryClient } from "@tanstack/react-query";
import Constants from "expo-constants";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Alert, Linking, Pressable, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Callout } from "@/components/ui/callout";
import { Icon } from "@/components/ui/icon";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { PageHeader } from "@/components/ui/page-header";
import { Screen } from "@/components/ui/screen";
import { SectionHeader } from "@/components/ui/section-header";
import { InitialBadge } from "@/components/ui/initial-badge";
import { Surface } from "@/components/ui/surface";
import { useRole } from "@/hooks/use-role";
import { useHasBusinessTools } from "@/features/business/api/use-has-business-tools";
import { useQueuedOperationsEnabled } from "@/features/bulk-jobs/api/use-queued-operations-enabled";
import { useSetupGuideEnabled } from "@/features/onboarding/api/use-setup-guide-enabled";
import { usePublishedOrgProfileUrl } from "@/features/org-profile/api/use-published-org-profile-url";
import { usePendingSaves } from "@/features/scanner/api/use-pending-saves";
import { forgetRecentSearches } from "@/features/search/lib/recent-searches";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { useActiveOrg } from "@/hooks/use-org";
import { useTheme } from "@/hooks/use-theme";
import { signOutAndForgetPushDevice } from "@/features/push-notifications/lib/sign-out";
import { useSession } from "@/lib/auth/session";
import { WEB_PRIVACY_POLICY_PATH, WEB_TERMS_OF_USE_PATH } from "@/lib/constants/auth";
import { API_BASE, WEB_URL } from "@/lib/constants/config";
import { BACKGROUND_TASKS_PATHNAME } from "@/lib/constants/bulk-jobs";
import { SETUP_GUIDE_PATH } from "@/lib/constants/onboarding";
import { PROFILE_INITIAL_BADGE_SIZE } from "@/lib/constants/account";
import { SPACING } from "@/lib/constants/theme";

export default function MenuScreen() {
  const { t } = useTranslation();
  const { isStaff } = useRole();
  const queryClient = useQueryClient();
  const colors = useTheme();
  const { user, organizations, activeOrgId } = useSession();
  const activeOrg = useActiveOrg();
  const { pendingCount } = usePendingSaves();
  const sorter = useSorter();
  const hasBusinessTools = useHasBusinessTools();
  const isSetupGuideEnabled = useSetupGuideEnabled();
  const showsBackgroundTasks = useQueuedOperationsEnabled();
  const publicProfileUrl = usePublishedOrgProfileUrl();
  const confirmSignOut = () =>
    Alert.alert(
      t("account.signOutConfirm.title"),
      pendingCount > 0
        ? t("account.signOutConfirm.pendingScans", { count: pendingCount })
        : t("account.signOutConfirm.description"),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("account.signOut"),
          style: "destructive",
          onPress: () => {
            queryClient.clear();
            forgetRecentSearches();
            void signOutAndForgetPushDevice();
          },
        },
      ],
    );

  return (
    <Screen header={<PageHeader title={t("tabs.menu")} onBack={() => router.back()} />}>
      <Surface padded={false}>
        <Pressable
          accessibilityRole="button"
          accessibilityHint={t("account.settingsRow")}
          onPress={() => router.push("/profile")}
          style={({ pressed }) => ({
            flexDirection: "row",
            alignItems: "center",
            gap: SPACING.md,
            padding: SPACING.lg,
            backgroundColor: pressed ? colors.tonal : "transparent",
          })}
        >
          <InitialBadge initials={getInitials(user?.name ?? user?.email)} tone="solid" size={PROFILE_INITIAL_BADGE_SIZE} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <AppText size="lg" heading weight="bold" numberOfLines={1} accessibilityRole="header">
              {user?.name || user?.email}
            </AppText>
            {user?.name && user.email ? (
              <AppText size="sm" tone="secondary" numberOfLines={1}>
                {user.email}
              </AppText>
            ) : null}
            {activeOrg ? (
              <AppText size="sm" tone="secondary" numberOfLines={1}>
                {`${activeOrg.name} · ${t(`account.roles.${activeOrg.role}`, { defaultValue: activeOrg.role })}`}
              </AppText>
            ) : null}
          </View>
          <Icon name="chevron" size={16} color={colors.foregroundSecondary} />
        </Pressable>
      </Surface>
      {pendingCount > 0 ? (
        <ListGroup>
          <ListRow
            icon="upload"
            title={t("account.pendingSaves.title", { count: pendingCount })}
            subtitle={t("account.pendingSaves.description")}
            subtitleNumberOfLines={0}
          />
        </ListGroup>
      ) : null}
      {organizations.length === 0 ? <Callout tone="warning" title={t("account.noOrganizations")} /> : null}
      <View style={{ gap: SPACING.sm }}>
        <SectionHeader title={t("tabs.sorter")} />
        <ListGroup>
          <ListRow
            icon="sorter"
            title={t("account.sorterConnection")}
            value={sorter.isConnected ? t("account.sorterConnected") : t("account.sorterNotConnected")}
            onPress={() => router.push("/sorter")}
          />
          <ListRow icon="rules" title={t("rules.title")} onPress={() => router.push("/rules")} />
          <ListRow icon="stats" title={t("tabs.stats")} onPress={() => router.push("/stats")} />
          <ListRow icon="monitor" title={t("machines.title")} onPress={() => router.push("/machines")} />
        </ListGroup>
      </View>
      {hasBusinessTools ? null : (
        <View style={{ gap: SPACING.sm }}>
          <SectionHeader title={t("business.title")} />
          <ListGroup>
            <ListRow
              icon="coins"
              title={t("business.views.intake")}
              subtitle={t("business.intake.entrySubtitle")}
              onPress={() => router.push({ pathname: "/business", params: { view: "intake" } })}
            />
            <ListRow
              icon="checkAll"
              title={t("business.views.picks")}
              subtitle={t("business.picks.entrySubtitle")}
              onPress={() => router.push({ pathname: "/business", params: { view: "picks" } })}
            />
          </ListGroup>
        </View>
      )}
      <View style={{ gap: SPACING.sm }}>
        <SectionHeader title={t("account.manageSection")} />
        <ListGroup>
          <ListRow
            icon="adjust"
            title={t("settings.title")}
            subtitle={t("settings.entrySubtitle")}
            onPress={() => router.push("/settings")}
          />
          {publicProfileUrl ? (
            <ListRow icon="external" title={t("account.viewPublicProfile")} onPress={() => void Linking.openURL(publicProfileUrl)} />
          ) : null}
          {showsBackgroundTasks ? (
            <ListRow
              icon="clock"
              title={t("bulkJobs.page.title")}
              subtitle={t("bulkJobs.page.description")}
              onPress={() => router.push(BACKGROUND_TASKS_PATHNAME)}
            />
          ) : null}
          <ListRow icon="health" title={t("health.title")} subtitle={t("health.subtitle")} onPress={() => router.push("/health")} />
          {isStaff ? (
            <ListRow icon="admin" title={t("admin.title")} subtitle={t("admin.entrySubtitle")} onPress={() => router.push("/admin")} />
          ) : null}
        </ListGroup>
      </View>
      <View style={{ gap: SPACING.sm }}>
        <SectionHeader title={t("account.about")} />
        <ListGroup>
          <ListRow
            icon="sparkles"
            title={t("featureHighlights.title")}
            subtitle={t("featureHighlights.entrySubtitle")}
            onPress={() => router.push("/whats-new")}
          />
          {isSetupGuideEnabled && activeOrgId ? (
            <ListRow
              icon="help"
              title={t("setupGuide.entry")}
              subtitle={t("setupGuide.entrySubtitle")}
              onPress={() => router.push(SETUP_GUIDE_PATH)}
            />
          ) : null}
          <ListRow
            icon="external"
            title={t("account.privacyPolicy")}
            accessibilityHint={t("account.opensInBrowser")}
            onPress={() => void Linking.openURL(`${WEB_URL}${WEB_PRIVACY_POLICY_PATH}`)}
          />
          <ListRow
            icon="external"
            title={t("account.termsOfUse")}
            accessibilityHint={t("account.opensInBrowser")}
            onPress={() => void Linking.openURL(`${WEB_URL}${WEB_TERMS_OF_USE_PATH}`)}
          />
          <ListRow title={t("account.server")} value={API_BASE.replace(/^https?:\/\//, "")} />
          <ListRow title={t("account.version")} value={Constants.expoConfig?.version ?? ""} />
        </ListGroup>
      </View>
      <ListGroup>
        <ListRow
          icon="logout"
          tone="destructive"
          title={t("account.signOut")}
          onPress={confirmSignOut}
        />
      </ListGroup>
    </Screen>
  );
}
