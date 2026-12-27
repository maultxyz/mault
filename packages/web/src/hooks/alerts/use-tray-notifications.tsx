import { useBackgroundTasks } from "@/features/bulk-jobs/api/use-background-tasks";
import {
  FinishedBulkJobActions,
  StoppedBulkJobActions,
} from "@/features/bulk-jobs/components/background-task-actions";
import { bulkJobPath } from "@/features/bulk-jobs/lib/bulk-job-path";
import { useAutoRepriceAlert } from "@/features/business/api/use-auto-reprice-alert";
import {
  useMyCardReservationActions,
  useMyCardReservationAlerts,
} from "@/features/card-reservations/api/use-my-card-reservations";
import { useReservationRequestsToPull } from "@/features/card-reservations/api/use-reservation-requests-to-pull";
import { usePendingTradeOffers } from "@/features/trade-offers/api/trade-offers";
import {
  useDeclinedTradeOfferAlerts,
  useMarkTradeOfferDeclinesSeen,
} from "@/features/trade-offers/api/use-outgoing-trade-offers";
import { useAppAlertsContext } from "@/hooks/alerts/use-app-alerts";
import { PRICING_CHANGES_PATH, reservationRequestsPath } from "@/lib/constants/business";
import { MY_RESERVATIONS_PATH, sentTradeOfferPath, tradeOfferPath } from "@/lib/constants/trade-offers";
import type { TrayNotification, TrayNotifications } from "@/lib/interfaces/alerts";
import {
  bulkJobLabel,
  canDismissFailedBulkJob,
  finishedBulkJobCount,
  groupNotificationTrayEntries,
  TRADE_OFFER_TRAY_MESSAGE_KEYS,
  tradeOfferMessageValues,
  tradeOfferOfferKind,
} from "@magic-vault/shared";
import { IconAlertTriangle, IconArrowsExchange, IconBookmark, IconCircleCheck, IconTag } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function useTrayNotifications(): TrayNotifications {
  const { t } = useTranslation("common");
  const { trayAlerts, clear } = useAppAlertsContext();
  const tradeOffers = usePendingTradeOffers();
  const reservationRequests = useReservationRequestsToPull();
  const reservationAlerts = useMyCardReservationAlerts();
  const { markSeen: markReservationsSeen } = useMyCardReservationActions();
  const declinedOffers = useDeclinedTradeOfferAlerts();
  const markDeclinesSeen = useMarkTradeOfferDeclinesSeen();
  const { alert: repriceRun, markSeen: markRepriceSeen } = useAutoRepriceAlert();
  const { jobs, notices, dismissNotice, dismissFailedJob } = useBackgroundTasks();
  const failedJobs = jobs.filter((job) => job.hasFailed);

  const alertNotifications = trayAlerts.map((alert): TrayNotification => ({
    id: alert.id,
    severity: alert.severity,
    needsAction: !alert.isClearable,
    occurredAt: null,
    icon: alert.icon,
    message: alert.message,
    externalLink: alert.link,
    actions: alert.actions,
    dismissLabel: t("alerts.tray.dismissAnnouncement"),
    onDismiss: alert.isClearable ? () => clear(alert.id) : undefined,
  }));

  const newNotifications: TrayNotification[] = [
    ...failedJobs.map((job): TrayNotification => {
      const task = t(`bulkJobs.task.${bulkJobLabel(job)}`, { name: job.subjectName, target: job.targetName ?? "" });
      const onDismiss = () => dismissFailedJob(job.guid);
      return {
        id: `failed-job-${job.guid}`,
        severity: "danger",
        needsAction: true,
        occurredAt: null,
        icon: IconAlertTriangle,
        message: t("bulkJobs.failedTitle", { task }),
        detail: t("bulkJobs.counts", { processed: job.processedCount, total: job.totalCount }),
        actions: <StoppedBulkJobActions job={job} onDismiss={onDismiss} showsOnlyExtraActions />,
        dismissLabel: t("bulkJobs.tray.dismissFor", { task }),
        onDismiss: canDismissFailedBulkJob(job) ? onDismiss : undefined,
      };
    }),
    ...tradeOffers.map((offer): TrayNotification => ({
      id: `trade-offer-${offer.guid}`,
      severity: "info",
      needsAction: true,
      occurredAt: offer.createdAt,
      icon: IconArrowsExchange,
      message: t(TRADE_OFFER_TRAY_MESSAGE_KEYS[tradeOfferOfferKind(offer)], {
        name: offer.guestName,
        ...tradeOfferMessageValues(offer),
      }),
      detail: t("tradeOffers.trayHeading"),
      path: tradeOfferPath(offer.guid),
    })),
    ...reservationRequests.map((group): TrayNotification => ({
      id: `reservation-request-${group.requestGuid}`,
      severity: "info",
      needsAction: true,
      occurredAt: group.createdAt,
      icon: IconBookmark,
      message: t("reservations.trayToPull", { name: group.guestName, count: group.toPullCount }),
      detail: t("reservations.trayHeading"),
      path: reservationRequestsPath([group.requestGuid]),
    })),
    ...reservationAlerts.map((reservation): TrayNotification => ({
      id: `reservation-${reservation.guid}`,
      severity: "info",
      needsAction: false,
      occurredAt: reservation.guestAlertAt,
      icon: IconBookmark,
      message: t(`myReservations.alerts.${reservation.guestAlert}`, {
        card: reservation.card.name,
        catalog: reservation.catalogName ?? t("myReservations.unknownCatalog"),
      }),
      detail: t("myReservations.trayHeading"),
      path: MY_RESERVATIONS_PATH,
      dismissLabel: t("myReservations.dismissFor", { card: reservation.card.name }),
      onDismiss: () => markReservationsSeen.mutate([reservation.guid]),
    })),
    ...declinedOffers.map((offer): TrayNotification => {
      const name = offer.sentToName ?? t("tradeOffers.sent.unknownRecipient");
      return {
        id: `declined-offer-${offer.guid}`,
        severity: "warning",
        needsAction: false,
        occurredAt: offer.respondedAt,
        icon: IconArrowsExchange,
        message: t("tradeOffers.sent.declineAlerts.message", { name }),
        detail: t("tradeOffers.sent.declineAlerts.trayHeading"),
        path: sentTradeOfferPath(offer.guid),
        dismissLabel: t("tradeOffers.sent.declineAlerts.dismissFor", { name }),
        onDismiss: () => markDeclinesSeen.mutate([offer.guid]),
      };
    }),
    ...notices.map((notice): TrayNotification => {
      const { job, finishedAt } = notice;
      const label = bulkJobLabel(job);
      const task = t(`bulkJobs.finished.${label}`, { name: job.subjectName, target: job.targetName ?? "" });
      const dismiss = () => dismissNotice(job.guid);
      return {
        id: `finished-job-${job.guid}`,
        severity: "info",
        needsAction: false,
        occurredAt: finishedAt,
        icon: IconCircleCheck,
        iconClass: "text-success-foreground",
        message: task,
        detail: t(label === "reprice" ? "bulkJobs.tray.pricesChanged" : "bulkJobs.finishedDescription", {
          count: finishedBulkJobCount(job),
        }),
        path: bulkJobPath(job) ?? undefined,
        actions: <FinishedBulkJobActions job={job} onDismiss={dismiss} showsOnlyExtraActions />,
        dismissLabel: t("bulkJobs.tray.dismissFor", { task }),
        onOpen: dismiss,
        onDismiss: dismiss,
      };
    }),
  ];
  if (repriceRun) {
    newNotifications.push({
      id: `auto-reprice-${repriceRun.repricedAt}`,
      severity: "info",
      needsAction: false,
      occurredAt: repriceRun.repricedAt,
      icon: IconTag,
      message: t("alerts.autoReprice.message", { count: repriceRun.changedCount }),
      detail: t("alerts.autoReprice.trayHeading"),
      path: PRICING_CHANGES_PATH,
      dismissLabel: t("alerts.autoReprice.dismissLabel"),
      onDismiss: () => markRepriceSeen(repriceRun),
    });
  }

  return {
    ...groupNotificationTrayEntries([...newNotifications, ...alertNotifications]),
    runningJobs: jobs.filter((job) => !job.hasFailed),
    unseenCount: newNotifications.length,
  };
}
