import { router, useGlobalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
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
import { useAppAlerts } from "@/features/stream/api/use-app-alerts";
import { pendingTradeOffersQueryOptions } from "@/features/trade-offers/api/trade-offers";
import { AlertsSheet } from "@/features/stream/components/alerts-sheet";
import { usePriceUpdateCardCount } from "@/features/business/api/use-price-update-card-count";
import { useBackgroundTasks } from "@/features/bulk-jobs/api/use-background-tasks";
import { bulkJobHref } from "@/features/bulk-jobs/lib/bulk-job-href";
import { useAutoRepriceAlert } from "@/features/business/api/use-auto-reprice-alert";
import { usePriceWarningSummary } from "@/features/business/api/use-price-warnings";
import { useReservationRequestsToPull } from "@/features/business/api/use-reservation-requests-to-pull";
import {
  BUSINESS_PRICING_PATH,
  BUSINESS_RESERVATIONS_VIEW,
  BUSINESS_TAB_PATHNAME,
  PRICE_WARNINGS_PARAM_VALUE,
  PRICING_CHANGES_TAB,
  PRICING_UPDATES_TAB,
} from "@/lib/constants/business";
import { BACKGROUND_TASKS_PATHNAME } from "@/lib/constants/bulk-jobs";
import { myCardReservationsQueryOptions } from "@/features/card-reservations/api/my-card-reservations";
import { outgoingTradeOffersQueryOptions } from "@/features/trade-offers/api/outgoing-trade-offers";
import { useSession } from "@/lib/auth/session";
import { ValidateMatchesTopBarButton } from "@/features/match-validations/components/validate-matches-top-bar-button";
import { useMatchValidationsEnabled } from "@/features/match-validations/api/use-match-validations-enabled";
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
  const orgId = org?.id ?? null;
  const alerts = useAppAlerts();
  const showsMatchValidations = useMatchValidationsEnabled();
  const { data: tradeOffers = [] } = useQuery(pendingTradeOffersQueryOptions(orgId));
  const { user, organizations } = useSession();
  const userId = user?.id ?? null;
  const switchOrg = useSwitchOrg();
  const canCreateOrganization = useMobileAccountToolsEnabled();
  const canSwitchOrganization = organizations.length > 1 || canCreateOrganization;
  const { data: myReservations = [] } = useQuery(myCardReservationsQueryOptions(userId));
  const reservationAlerts = myReservations.filter((reservation) => reservation.guestAlert !== null);
  const { data: outgoingTradeOffers = [] } = useQuery(outgoingTradeOffersQueryOptions(userId));
  const declinedTradeOffers = outgoingTradeOffers.filter((offer) => offer.hasUnseenDecline === true);
  const reservationRequestsToPull = useReservationRequestsToPull();
  const priceUpdateCardCount = usePriceUpdateCardCount();
  const { alert: autoRepriceAlert } = useAutoRepriceAlert();
  const priceWarningCount = usePriceWarningSummary()?.count ?? 0;
  const backgroundTasks = useBackgroundTasks();
  const notificationCount =
    backgroundTasks.notices.length +
    backgroundTasks.jobs.filter((job) => job.hasFailed).length +
    (priceUpdateCardCount > 0 ? 1 : 0) +
    (autoRepriceAlert ? 1 : 0) +
    (priceWarningCount > 0 ? 1 : 0) +
    alerts.length +
    tradeOffers.length +
    reservationRequestsToPull.length +
    reservationAlerts.length +
    declinedTradeOffers.length;
  const [openSheet, setOpenSheet] = useState<AppTopBarSheet | null>(null);
  const closeSheet = () => setOpenSheet(null);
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
        gap: SPACING.xs,
        paddingHorizontal: SPACING.sm + 2,
      }}
    >
      <BrandIcon size={TOP_BAR_BRAND_ICON_SIZE} color={colors.foreground} />
      {org ? (
        <View style={{ width: 1, height: 16, marginHorizontal: SPACING.xs, backgroundColor: colors.border }} />
      ) : null}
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
              backgroundColor: pressed ? colors.shellAccent : "transparent",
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
          backgroundColor: pressed ? colors.shellAccent : "transparent",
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
              borderColor: colors.shell,
            }}
          >
            <AppText size="2xs" weight="semibold" style={{ color: colors.onStatusStrong, lineHeight: COUNT_BADGE_LINE_HEIGHT }}>
              {notificationCount > ALERT_BADGE_MAX ? `${ALERT_BADGE_MAX}+` : String(notificationCount)}
            </AppText>
          </View>
        ) : null}
      </Pressable>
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
        backgroundTasks={backgroundTasks}
        onOpenBackgroundTask={(job) => {
          const href = bulkJobHref(job);
          closeSheet();
          if (href) router.push(href);
        }}
        onOpenBackgroundTasks={() => {
          closeSheet();
          router.push(BACKGROUND_TASKS_PATHNAME);
        }}
        alerts={alerts}
        tradeOffers={tradeOffers}
        reservationAlerts={reservationAlerts}
        declinedTradeOffers={declinedTradeOffers}
        reservationRequestsToPull={reservationRequestsToPull}
        priceUpdateCardCount={priceUpdateCardCount}
        onOpenPriceUpdates={() => {
          closeSheet();
          router.push({ pathname: BUSINESS_PRICING_PATH, params: { tab: PRICING_UPDATES_TAB } });
        }}
        autoRepriceAlert={autoRepriceAlert}
        onOpenPriceChanges={() => {
          closeSheet();
          router.push({ pathname: BUSINESS_PRICING_PATH, params: { tab: PRICING_CHANGES_TAB } });
        }}
        priceWarningCount={priceWarningCount}
        onOpenPriceWarnings={() => {
          closeSheet();
          router.push({
            pathname: BUSINESS_PRICING_PATH,
            params: { tab: PRICING_CHANGES_TAB, attention: PRICE_WARNINGS_PARAM_VALUE },
          });
        }}
        onOpenReservationRequests={() => {
          closeSheet();
          router.navigate({ pathname: BUSINESS_TAB_PATHNAME, params: { view: BUSINESS_RESERVATIONS_VIEW } });
        }}
        onOpenReservations={() => {
          closeSheet();
          router.navigate({ pathname: "/collections", params: { view: "trades", box: "reservations" } });
        }}
        onOpenTradeOffer={(guid) => {
          closeSheet();
          router.push({ pathname: "/trade-offer/[guid]", params: { guid } });
        }}
        onOpenSentTradeOffer={(guid) => {
          closeSheet();
          router.push({ pathname: "/sent-trade-offer/[guid]", params: { guid } });
        }}
        onClose={closeSheet}
      />
    </View>
  );
}
