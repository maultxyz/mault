import { Button } from "@/components/ui/button";
import { DynamicPopover } from "@/components/ui/responsive-popover";
import { useAutoRepriceAlert } from "@/features/business/api/use-auto-reprice-alert";
import { AutoRepriceAlertTraySection } from "@/features/business/components/auto-reprice-alert-tray-section";
import { useBackgroundTasks } from "@/features/bulk-jobs/api/use-background-tasks";
import { BackgroundTasksTraySection } from "@/features/bulk-jobs/components/background-tasks-tray-section";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { usePendingTradeOffers } from "@/features/trade-offers/api/trade-offers";
import { useDeclinedTradeOfferAlerts } from "@/features/trade-offers/api/use-outgoing-trade-offers";
import { DeclinedTradeOfferTraySection } from "@/features/trade-offers/components/declined-trade-offer-tray-section";
import { useMyCardReservationAlerts } from "@/features/card-reservations/api/use-my-card-reservations";
import { MyCardReservationTraySection } from "@/features/card-reservations/components/my-card-reservation-tray-section";
import { useReservationRequestsToPull } from "@/features/card-reservations/api/use-reservation-requests-to-pull";
import { ReservationRequestsTraySection } from "@/features/card-reservations/components/reservation-requests-tray-section";
import { BACKGROUND_TASKS_PATH } from "@/lib/constants/bulk-jobs";
import { tradeOfferPath } from "@/lib/constants/trade-offers";
import { Link } from "react-router-dom";
import { IconArrowsExchange, IconRefresh } from "@tabler/icons-react";
import { useAlertTrayRefresh } from "@/hooks/alerts/use-alert-tray-refresh";
import { useAppAlertsContext } from "@/hooks/alerts/use-app-alerts";
import type {
  AlertTrayItemProps,
  AlertTrayTriggerProps,
} from "@/lib/interfaces/alerts";
import { ALERT_SEVERITY_ICON_CLASS } from "@/lib/constants/colors";
import { cn } from "@/lib/utils";
import {
  TRADE_OFFER_TRAY_MESSAGE_KEYS,
  tradeOfferMessageValues,
  tradeOfferOfferKind,
} from "@magic-vault/shared";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";

function TrayItem({ alert }: AlertTrayItemProps) {
  const { t } = useTranslation("common");
  const Icon = alert.icon;

  return (
    <div className="flex items-start gap-2 rounded-md p-2 hover:bg-foreground/6">
      <Icon
        aria-hidden
        className={cn(
          "mt-0.5 size-3.5 shrink-0",
          ALERT_SEVERITY_ICON_CLASS[alert.severity],
        )}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="text-foreground">
          <span className="sr-only">{t(`a11y.severity.${alert.severity}`)} </span>
          {alert.link ? (
            <a
              href={alert.link}
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-2 hover:opacity-80"
            >
              {alert.message}
            </a>
          ) : (
            alert.message
          )}
        </span>
        {alert.actions && (
          <div className="flex flex-wrap gap-1">{alert.actions}</div>
        )}
      </div>
    </div>
  );
}

export function AlertTrayTrigger({
  trigger,
  side = "right",
  align = "start",
}: AlertTrayTriggerProps) {
  const { t } = useTranslation("common");
  const tradeOffersHeadingId = useId();
  const { trayAlerts } = useAppAlertsContext();
  const tradeOffers = usePendingTradeOffers();
  const reservationAlerts = useMyCardReservationAlerts();
  const declinedTradeOffers = useDeclinedTradeOfferAlerts();
  const reservationRequestsToPull = useReservationRequestsToPull();
  const autoRepriceAlert = useAutoRepriceAlert();
  const backgroundTasks = useBackgroundTasks();
  const showsBackgroundTasksLink = useFeatureFlag("queuedOperations");
  const runningTaskCount = backgroundTasks.jobs.filter((job) => !job.hasFailed).length;
  const attentionCount =
    backgroundTasks.notices.length +
    (backgroundTasks.jobs.length - runningTaskCount) +
    (autoRepriceAlert.alert ? 1 : 0) +
    trayAlerts.length +
    tradeOffers.length +
    reservationRequestsToPull.length +
    reservationAlerts.length +
    declinedTradeOffers.length;
  const [isTrayOpen, setIsTrayOpen] = useState(false);
  const { refresh, isRefreshing } = useAlertTrayRefresh();
  const [refreshStatus, setRefreshStatus] = useState("");
  const refreshTray = async () => {
    setRefreshStatus("");
    const succeeded = await refresh();
    setRefreshStatus(succeeded ? t("alerts.tray.refreshed") : t("alerts.tray.refreshFailed"));
  };

  return (
    <DynamicPopover
      open={isTrayOpen}
      onOpenChange={setIsTrayOpen}
      side={side}
      align={align}
      contentClassName="w-80"
      trigger={trigger(attentionCount)}
    >
      <div className="flex items-center justify-between px-1">
        <span className="text-sm font-medium">{t("alerts.tray.title")}</span>
        <div className="flex items-center gap-1.5">
          <span className="text-foreground/70">v{__APP_VERSION__}</span>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("alerts.tray.refresh")}
            title={t("alerts.tray.refresh")}
            disabled={isRefreshing}
            onClick={() => void refreshTray()}
          >
            <IconRefresh
              aria-hidden
              className={cn(isRefreshing && "animate-spin motion-reduce:animate-none")}
            />
          </Button>
        </div>
      </div>
      <span role="status" className="sr-only">
        {refreshStatus}
      </span>
      <BackgroundTasksTraySection
        tasks={backgroundTasks}
        onNavigate={() => setIsTrayOpen(false)}
      />
      {tradeOffers.length > 0 && (
        <section aria-labelledby={tradeOffersHeadingId} className="flex flex-col gap-0.5">
          <h3
            id={tradeOffersHeadingId}
            className="px-1 pt-1 text-xs font-medium tracking-wide text-foreground/70 uppercase"
          >
            {t("tradeOffers.trayHeading")}
          </h3>
          {tradeOffers.map((offer) => (
            <div key={offer.guid} className="flex items-start gap-2 rounded-md p-2 hover:bg-foreground/6">
              <IconArrowsExchange
                className={cn("mt-0.5 size-3.5 shrink-0", ALERT_SEVERITY_ICON_CLASS.info)}
                aria-hidden
              />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className="text-foreground">
                  {t(TRADE_OFFER_TRAY_MESSAGE_KEYS[tradeOfferOfferKind(offer)], {
                    name: offer.guestName,
                    ...tradeOfferMessageValues(offer),
                  })}
                </span>
                <div className="flex flex-wrap gap-1">
                  <Button
                    variant="outline"
                    nativeButton={false}
                    render={<Link to={tradeOfferPath(offer.guid)} />}
                    onClick={() => setIsTrayOpen(false)}
                  >
                    {t("tradeOffers.review")}
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </section>
      )}
      <ReservationRequestsTraySection
        groups={reservationRequestsToPull}
        onNavigate={() => setIsTrayOpen(false)}
      />
      <AutoRepriceAlertTraySection
        autoRepriceAlert={autoRepriceAlert}
        onNavigate={() => setIsTrayOpen(false)}
      />
      <DeclinedTradeOfferTraySection
        offers={declinedTradeOffers}
        onNavigate={() => setIsTrayOpen(false)}
      />
      <MyCardReservationTraySection
        alerts={reservationAlerts}
        onNavigate={() => setIsTrayOpen(false)}
      />
      {attentionCount + runningTaskCount === 0 ? (
        <p className="px-1 py-4 text-center text-foreground/70">
          {t("alerts.tray.empty")}
        </p>
      ) : (
        <div className="flex flex-col gap-0.5">
          {trayAlerts.map((alert) => (
            <TrayItem key={alert.id} alert={alert} />
          ))}
        </div>
      )}
      {showsBackgroundTasksLink && (
        <Button
          variant="ghost"
          nativeButton={false}
          render={<Link to={BACKGROUND_TASKS_PATH} />}
          onClick={() => setIsTrayOpen(false)}
        >
          {t("bulkJobs.page.seeAll")}
        </Button>
      )}
    </DynamicPopover>
  );
}
