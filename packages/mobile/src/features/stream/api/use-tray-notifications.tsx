import {
  bulkJobLabel,
  canDismissFailedBulkJob,
  finishedBulkJobCount,
  groupNotificationTrayEntries,
  hasScanPhotoZipDownload,
  TRADE_OFFER_TRAY_MESSAGE_KEYS,
  tradeOfferMessageValues,
  tradeOfferOfferKind,
} from "@magic-vault/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, type Href } from "expo-router";
import { useTranslation } from "react-i18next";
import { Linking } from "react-native";
import { useBackgroundTasks } from "@/features/bulk-jobs/api/use-background-tasks";
import { BulkJobNoticeActions, BulkJobRetryButton } from "@/features/bulk-jobs/components/background-tasks-alerts";
import { bulkJobHref } from "@/features/bulk-jobs/lib/bulk-job-href";
import { useAutoRepriceAlert } from "@/features/business/api/use-auto-reprice-alert";
import { usePriceUpdateCardCount } from "@/features/business/api/use-price-update-card-count";
import { usePriceWarningSummary } from "@/features/business/api/use-price-warnings";
import { useReservationRequestsToPull } from "@/features/business/api/use-reservation-requests-to-pull";
import {
  markMyCardReservationAlertsSeen,
  myCardReservationsQueryKey,
  myCardReservationsQueryOptions,
} from "@/features/card-reservations/api/my-card-reservations";
import { useAppAlerts } from "@/features/stream/api/use-app-alerts";
import { dismissAlert } from "@/features/stream/lib/dismissed-alerts-store";
import {
  markOutgoingTradeOfferDeclinesSeen,
  outgoingTradeOffersQueryOptions,
} from "@/features/trade-offers/api/outgoing-trade-offers";
import { pendingTradeOffersQueryOptions } from "@/features/trade-offers/api/trade-offers";
import { useActiveOrgId } from "@/hooks/use-org";
import { useSession } from "@/lib/auth/session";
import {
  BUSINESS_PRICING_PATH,
  BUSINESS_RESERVATIONS_VIEW,
  BUSINESS_TAB_PATHNAME,
  PRICE_REVIEW_ROUTE,
  PRICE_UPDATES_REVIEW_VIEW,
  PRICE_WARNINGS_REVIEW_VIEW,
  PRICING_CHANGES_TAB,
} from "@/lib/constants/business";
import type { TrayNotification, TrayNotifications } from "@/lib/interfaces/stream";

export function useTrayNotifications(closeTray: () => void): TrayNotifications {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const orgId = useActiveOrgId();
  const userId = useSession().user?.id ?? null;
  const alerts = useAppAlerts();
  const { data: tradeOffers = [] } = useQuery(pendingTradeOffersQueryOptions(orgId));
  const { data: myReservations = [] } = useQuery(myCardReservationsQueryOptions(userId));
  const { data: outgoingTradeOffers = [] } = useQuery(outgoingTradeOffersQueryOptions(userId));
  const reservationRequests = useReservationRequestsToPull();
  const priceUpdateCardCount = usePriceUpdateCardCount();
  const priceWarningCount = usePriceWarningSummary()?.count ?? 0;
  const { alert: repriceRun, markSeen: markRepriceSeen } = useAutoRepriceAlert();
  const { jobs, notices, dismissNotice, dismissFailedJob } = useBackgroundTasks();
  const { mutate: markReservationsSeen } = useMutation({
    mutationFn: markMyCardReservationAlertsSeen,
    onSettled: () => queryClient.invalidateQueries({ queryKey: myCardReservationsQueryKey(userId) }),
  });
  const { mutate: markDeclinesSeen } = useMutation({
    mutationFn: markOutgoingTradeOfferDeclinesSeen,
    onSettled: () => queryClient.invalidateQueries({ queryKey: outgoingTradeOffersQueryOptions(userId).queryKey }),
  });

  const open = (href: Href) => () => {
    closeTray();
    router.push(href);
  };
  const openTab = (href: Href) => () => {
    closeTray();
    router.navigate(href);
  };

  const notifications: TrayNotification[] = [
    ...jobs
      .filter((job) => job.hasFailed)
      .map((job): TrayNotification => {
        const task = t(`bulkJobs.task.${bulkJobLabel(job)}`, { name: job.subjectName, target: job.targetName ?? "" });
        return {
          id: `failed-job-${job.guid}`,
          severity: "danger",
          needsAction: true,
          occurredAt: null,
          icon: "warning",
          message: t("bulkJobs.failedTitle", { task }),
          detail: t("bulkJobs.counts", { processed: job.processedCount, total: job.totalCount }),
          actions: <BulkJobRetryButton job={job} />,
          dismissLabel: t("bulkJobs.tray.dismissFor", { task }),
          onDismiss: canDismissFailedBulkJob(job) ? () => dismissFailedJob(job.guid) : undefined,
        };
      }),
    ...alerts.map((alert): TrayNotification => {
      const { link } = alert;
      return {
        id: alert.id,
        severity: alert.severity,
        needsAction: alert.isDismissible === undefined,
        occurredAt: null,
        icon: alert.severity === "info" ? "info" : "warning",
        message: alert.message,
        opensExternalLink: !!link,
        onPress: link ? () => void Linking.openURL(link) : undefined,
        dismissLabel: t("alerts.dismissAlert", { message: alert.message }),
        onDismiss: alert.isDismissible ? () => dismissAlert(alert.id) : undefined,
      };
    }),
    ...tradeOffers.map((offer): TrayNotification => ({
      id: `trade-offer-${offer.guid}`,
      severity: "info",
      needsAction: true,
      occurredAt: offer.createdAt,
      icon: "transfer",
      message: t(TRADE_OFFER_TRAY_MESSAGE_KEYS[tradeOfferOfferKind(offer)], {
        name: offer.guestName,
        ...tradeOfferMessageValues(offer),
      }),
      detail: t("tradeOffers.trayHeading"),
      onPress: open({ pathname: "/trade-offer/[guid]", params: { guid: offer.guid } }),
    })),
    ...reservationRequests.map((group): TrayNotification => ({
      id: `reservation-request-${group.requestGuid}`,
      severity: "info",
      needsAction: true,
      occurredAt: group.createdAt,
      icon: "bookmark",
      message: t("business.reservations.trayToPull", { name: group.guestName, count: group.toPullCount }),
      detail: t("business.reservations.trayHeading"),
      onPress: openTab({ pathname: BUSINESS_TAB_PATHNAME, params: { view: BUSINESS_RESERVATIONS_VIEW } }),
    })),
    ...myReservations
      .filter((reservation) => reservation.guestAlert !== null)
      .map((reservation): TrayNotification => ({
        id: `reservation-${reservation.guid}`,
        severity: "info",
        needsAction: false,
        occurredAt: reservation.guestAlertAt,
        icon: "bookmark",
        message: t(`myReservations.alerts.${reservation.guestAlert}`, {
          card: reservation.card.name,
          catalog: reservation.catalogName ?? t("myReservations.unknownCatalog"),
        }),
        detail: t("myReservations.trayHeading"),
        onPress: openTab({ pathname: "/collections", params: { view: "trades", box: "reservations" } }),
        dismissLabel: t("myReservations.dismissFor", { card: reservation.card.name }),
        onDismiss: () => markReservationsSeen([reservation.guid]),
      })),
    ...outgoingTradeOffers
      .filter((offer) => offer.hasUnseenDecline === true)
      .map((offer): TrayNotification => {
        const name = offer.sentToName ?? t("tradeOffers.sent.unknownRecipient");
        return {
          id: `declined-offer-${offer.guid}`,
          severity: "warning",
          needsAction: false,
          occurredAt: offer.respondedAt,
          icon: "transfer",
          message: t("tradeOffers.sent.declineAlerts.message", { name }),
          detail: t("tradeOffers.sent.declineAlerts.trayHeading"),
          onPress: open({ pathname: "/sent-trade-offer/[guid]", params: { guid: offer.guid } }),
          dismissLabel: t("tradeOffers.sent.declineAlerts.dismissFor", { name }),
          onDismiss: () => markDeclinesSeen([offer.guid]),
        };
      }),
    ...notices.map(({ job, finishedAt }): TrayNotification => {
      const label = bulkJobLabel(job);
      const task = t(`bulkJobs.finished.${label}`, { name: job.subjectName, target: job.targetName ?? "" });
      const href = bulkJobHref(job);
      const dismiss = () => dismissNotice(job.guid);
      return {
        id: `finished-job-${job.guid}`,
        severity: "info",
        needsAction: false,
        occurredAt: finishedAt,
        icon: "check",
        isSuccess: true,
        message: task,
        detail: t(label === "reprice" ? "bulkJobs.tray.pricesChanged" : "bulkJobs.finishedDescription", {
          count: finishedBulkJobCount(job),
        }),
        onPress: href
          ? () => {
              dismiss();
              open(href)();
            }
          : undefined,
        actions:
          job.undoRunId || hasScanPhotoZipDownload(job) ? (
            <BulkJobNoticeActions job={job} onUndone={dismiss} />
          ) : undefined,
        dismissLabel: t("bulkJobs.tray.dismissFor", { task }),
        onDismiss: dismiss,
      };
    }),
  ];
  if (priceWarningCount > 0) {
    notifications.push({
      id: "price-warnings",
      severity: "warning",
      needsAction: true,
      occurredAt: null,
      icon: "warning",
      message: t("business.priceWarnings.callout", { count: priceWarningCount }),
      detail: t("business.priceWarnings.heading"),
      onPress: open({ pathname: PRICE_REVIEW_ROUTE, params: { view: PRICE_WARNINGS_REVIEW_VIEW } }),
    });
  }
  if (priceUpdateCardCount > 0) {
    notifications.push({
      id: "price-updates",
      severity: "warning",
      needsAction: true,
      occurredAt: null,
      icon: "refresh",
      message: t("business.priceUpdatesAlert.trayMessage", { count: priceUpdateCardCount }),
      detail: t("business.priceUpdatesAlert.trayHeading"),
      onPress: open({ pathname: PRICE_REVIEW_ROUTE, params: { view: PRICE_UPDATES_REVIEW_VIEW } }),
    });
  }
  if (repriceRun) {
    notifications.push({
      id: `auto-reprice-${repriceRun.repricedAt}`,
      severity: "info",
      needsAction: false,
      occurredAt: repriceRun.repricedAt,
      icon: "tag",
      message: t("business.autoRepriceAlert.trayMessage", { count: repriceRun.changedCount }),
      detail: t("business.autoRepriceAlert.trayHeading"),
      onPress: open({ pathname: BUSINESS_PRICING_PATH, params: { tab: PRICING_CHANGES_TAB } }),
      dismissLabel: t("business.autoRepriceAlert.dismissLabel"),
      onDismiss: () => markRepriceSeen(repriceRun),
    });
  }

  return {
    ...groupNotificationTrayEntries(notifications),
    runningJobs: jobs.filter((job) => !job.hasFailed),
    hasBackgroundJobs: jobs.length + notices.length > 0,
    count: notifications.length,
  };
}
