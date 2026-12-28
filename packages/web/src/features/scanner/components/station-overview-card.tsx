import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StationStatusDot } from "@/features/scanner/components/station-status-dot";
import {
  COLLECTION_TILE_CLASS,
  COLLECTION_TILE_LIVE_CLASS,
  COLLECTION_TILE_SELECTED_CLASS,
} from "@/lib/constants/collections";
import { CARD_TILE_SELECT_CHECKBOX_VISIBILITY_CLASS } from "@/lib/constants/card-grid";
import {
  STATION_STATUS_BADGE_VARIANTS,
  STATION_TILE_ATTENTION_CLASS,
} from "@/lib/constants/scanner";
import type { StationOverviewCardProps } from "@/lib/interfaces/stations";
import { cn } from "@/lib/utils";
import { nearlyFullBinNumbers } from "@magic-vault/shared";
import { IconAlertTriangle, IconDots } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function StationOverviewCard({
  name,
  status,
  camera,
  bins,
  collectionName,
  totalCount,
  sessionScanCount = 0,
  attentionLabel,
  attentionHelp,
  statusLabel,
  presetName,
  cardsPerMinute,
  binFill,
  showsRunDetails = false,
  onOpen,
  openLabel,
  action,
  menu,
  selected = false,
  onToggleSelect,
}: StationOverviewCardProps) {
  const { t, i18n } = useTranslation("scanner");
  const defaultStatusLabel = {
    sorting: t("scannerPip.sorting"),
    paused: t("scannerPip.paused"),
    ready: t("stations.overview.ready"),
    attention: t("stations.attention.needsAttention"),
    offline: t("stations.overview.offline"),
  }[status];
  const nearlyFullBins = showsRunDetails ? nearlyFullBinNumbers(binFill) : [];
  const runDetails = showsRunDetails
    ? [
        presetName,
        sessionScanCount > 0
          ? t("stations.overview.sessionCount", { count: sessionScanCount })
          : t("cardCount", { count: totalCount }),
        cardsPerMinute == null
          ? null
          : t("stations.overview.cardsPerMinute", {
              rate: new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 1 }).format(cardsPerMinute),
            }),
      ].filter((detail): detail is string => !!detail)
    : null;

  const cameraArea = (
    <div className="relative aspect-[2.5/3.5] overflow-hidden bg-black">
      {camera}
      {attentionLabel && (
        <div className="absolute inset-x-0 bottom-0 flex items-center gap-1.5 bg-destructive px-3 py-2 text-xs font-medium text-white">
          <IconAlertTriangle className="size-3.5 shrink-0" />
          <span className="truncate">{attentionLabel}</span>
        </div>
      )}
    </div>
  );

  return (
    <article
      className={cn(
        COLLECTION_TILE_CLASS,
        selected
          ? COLLECTION_TILE_SELECTED_CLASS
          : status === "attention"
            ? STATION_TILE_ATTENTION_CLASS
            : status === "sorting" && COLLECTION_TILE_LIVE_CLASS,
      )}
    >
      {onOpen ? (
        <button
          type="button"
          onClick={onOpen}
          aria-label={[attentionLabel, openLabel].filter(Boolean).join(": ")}
          className="block text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          {cameraArea}
        </button>
      ) : (
        cameraArea
      )}
      {bins}
      <div className="pointer-events-none absolute inset-x-2 top-2 flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge
            variant={STATION_STATUS_BADGE_VARIANTS[status]}
            className="shadow-sm"
          >
            <StationStatusDot status={status} />
            {statusLabel ?? defaultStatusLabel}
          </Badge>
          {onToggleSelect && (
            <span
              className={cn(
                "pointer-events-auto flex size-6 items-center justify-center rounded-md bg-background/80 shadow-sm backdrop-blur-sm",
                CARD_TILE_SELECT_CHECKBOX_VISIBILITY_CLASS,
              )}
            >
              <Checkbox
                checked={selected}
                onCheckedChange={onToggleSelect}
                aria-label={t("stations.overview.select", { name })}
              />
            </span>
          )}
        </div>
        <Badge
          variant="outline"
          className="max-w-1/2 truncate bg-background/80 backdrop-blur-sm"
        >
          {collectionName ?? t("scannerPip.noCollection")}
        </Badge>
      </div>
      <div className="flex flex-col gap-2 border-t p-3">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            {onOpen ? (
              <button
                type="button"
                onClick={onOpen}
                className="block max-w-full truncate rounded-sm text-left text-sm font-semibold hover:underline"
              >
                {name}
              </button>
            ) : (
              <p className="truncate text-sm font-semibold">{name}</p>
            )}
            <p className="truncate text-xs tabular-nums text-foreground/70">
              {runDetails
                ? runDetails.join(" · ")
                : `${t("cardCount", { count: totalCount })}${
                    sessionScanCount > 0
                      ? ` · ${t("stations.overview.sessionCount", { count: sessionScanCount })}`
                      : ""
                  }`}
            </p>
          </div>
          {(action || menu) && (
            <ButtonGroup className="shrink-0">
              {action}
              {menu && (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        size="icon"
                        variant="outline"
                        aria-label={t("stations.overview.moreActions", { name })}
                      />
                    }
                  >
                    <IconDots />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">{menu}</DropdownMenuContent>
                </DropdownMenu>
              )}
            </ButtonGroup>
          )}
        </div>
        {attentionLabel && attentionHelp && (
          <p className="text-xs text-foreground/70">{attentionHelp}</p>
        )}
        {nearlyFullBins.length > 0 && (
          <p className="flex items-center gap-1.5 text-xs font-medium text-warning-foreground">
            <IconAlertTriangle aria-hidden className="size-3.5 shrink-0" />
            {t("stations.overview.binsNearlyFull", {
              count: nearlyFullBins.length,
              bins: nearlyFullBins.join(", "),
            })}
          </p>
        )}
      </div>
    </article>
  );
}
