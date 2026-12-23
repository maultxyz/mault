import { classifyRouteReply } from "@magic-vault/shared";
import { reportSerialEvent } from "@/features/notifications/api/notification-settings";
import type { RouteCardToBinParams } from "@/lib/interfaces/scanner";

export async function routeCardToBin({
  route,
  sendRoute,
  toast,
  t,
  failedKey,
  cardName,
  collectionGuid,
  deviceGuid,
  isAutoFeedEnabled,
  isPipelinedFeedEnabled,
  isOverlappingRoutesEnabled,
  pause,
  triggerAutoFeedAfterRoutedCard,
  deferNextFeed,
  onJam,
  onRouted,
  feedCoordination,
}: RouteCardToBinParams): Promise<boolean> {
  const landingError = feedCoordination ? await feedCoordination.waitForCardToLand() : null;
  if (landingError) {
    toast.error(t("scannedCards.sorterError.title"), {
      description: landingError,
      duration: Infinity,
      dismissible: true,
    });
    pause();
    return false;
  }
  const feedNext = isAutoFeedEnabled() && isPipelinedFeedEnabled();
  const announceModuleOneClear = feedCoordination?.beginRoute(feedNext) ?? false;
  const response = await sendRoute(route, {
    feedNext,
    requireLoadedCard: true,
    announceModuleOneClear,
    overlap: isOverlappingRoutesEnabled?.() ?? false,
  });
  const startedNextFeedEarly = feedCoordination?.finishRoute() ?? false;
  const outcome = classifyRouteReply(response);

  if (outcome.kind === "routed") {
    onRouted?.();
    if (!outcome.fedNext && !startedNextFeedEarly && isAutoFeedEnabled()) {
      if (deferNextFeed) deferNextFeed(triggerAutoFeedAfterRoutedCard);
      else await triggerAutoFeedAfterRoutedCard();
    }
    return true;
  }

  if (outcome.kind === "noReply") {
    toast.error(t(`${failedKey}.title`), {
      description: t(`${failedKey}.description`, {
        binNumber: route.binNumber,
      }),
    });
  } else if (outcome.kind === "noLoadedCard") {
    toast.error(t("scannedCards.cardMissingBeforeRoute.title"), {
      description: t("scannedCards.cardMissingBeforeRoute.description", {
        binNumber: route.binNumber,
      }),
      duration: Infinity,
      dismissible: true,
    });
  } else if (outcome.kind === "hopperEmpty") {
    toast.error(t("feederEmpty.title"), {
      description: t("feederEmpty.description"),
      duration: Infinity,
      dismissible: true,
    });
  } else if (outcome.kind === "jam") {
    onJam({ module: outcome.module, binNumber: route.binNumber });
  } else if (outcome.kind === "error") {
    toast.error(t("scannedCards.sorterError.title"), {
      description: outcome.message,
      duration: Infinity,
      dismissible: true,
    });
  }

  if (outcome.kind !== "skipped" && outcome.kind !== "stopped") {
    void reportSerialEvent({
      command: "bin",
      sent: true,
      response:
        outcome.kind === "noReply"
          ? null
          : (response as Record<string, unknown>),
      cardName,
      binNumber: route.binNumber,
      collectionGuid,
      deviceGuid,
    });
  }
  pause();
  return false;
}
