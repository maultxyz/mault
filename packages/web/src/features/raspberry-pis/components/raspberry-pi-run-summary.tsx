import { Badge } from "@/components/ui/badge";
import { useCollections } from "@/features/collections/api/use-collections";
import { useNow } from "@/hooks/use-now";
import {
  RASPBERRY_PI_HUB_STATUS_BADGE_VARIANTS,
  RASPBERRY_PI_RATE_REFRESH_MS,
} from "@/lib/constants/raspberry-pis";
import type { RaspberryPiHubEntry } from "@/lib/interfaces/raspberry-pis";
import { piScanCardsPerMinute, raspberryPiHubStatus } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function RaspberryPiRunSummary({ host, machine }: RaspberryPiHubEntry) {
  const { t, i18n } = useTranslation("machines");
  const { collections } = useCollections();
  const now = useNow(RASPBERRY_PI_RATE_REFRESH_MS);
  const statusKey = raspberryPiHubStatus(host, machine);
  const scanState = host.scanState;
  const isRunning = statusKey === "sorting" || statusKey === "paused" || statusKey === "attention" || statusKey === "stopping";
  const cardsPerMinute = scanState && isRunning ? piScanCardsPerMinute(scanState, now) : null;
  const collectionName =
    machine?.collectionName ??
    collections.find((collection) => collection.guid === scanState?.collectionGuid)?.name ??
    null;
  const details = isRunning
    ? [
        collectionName ? t("collection", { name: collectionName }) : null,
        machine?.presetName ?? null,
        t("sessionCount", { count: scanState?.cardsScanned ?? 0 }),
        cardsPerMinute === null
          ? null
          : t("hub.cardsPerMinute", {
              rate: new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 1 }).format(cardsPerMinute),
            }),
      ].filter((detail): detail is string => !!detail)
    : [];

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <span role="status">
          <Badge variant={RASPBERRY_PI_HUB_STATUS_BADGE_VARIANTS[statusKey]}>{t(`hub.status.${statusKey}`)}</Badge>
        </span>
        {statusKey === "offline" && <span className="text-xs text-foreground/70">{t("hub.offlineHint")}</span>}
        {statusKey === "idle" && <span className="text-xs text-foreground/70">{t("hub.idleHint")}</span>}
      </div>
      {details.length > 0 && <p className="truncate text-xs text-foreground/70 tabular-nums">{details.join(" · ")}</p>}
      {isRunning && scanState?.lastCard?.name && (
        <p className="truncate text-xs text-foreground/70">{t("recent.lastCard", { name: scanState.lastCard.name })}</p>
      )}
    </div>
  );
}
