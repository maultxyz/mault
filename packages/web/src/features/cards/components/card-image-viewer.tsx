import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { DownloadScanImageButton } from "@/features/cards/components/download-scan-image-button";
import { CardImage } from "@/components/card-image";
import { ViewTabs } from "@/components/view-tabs";
import { CapturedImageThumb } from "@/features/cards/components/captured-image-thumb";
import { OcrRegionCrops } from "@/features/cards/components/ocr-region-crops";
import { OcrRegionOverlay } from "@/features/cards/components/ocr-region-overlay";
import type { CardImageViewerProps } from "@/lib/interfaces/cards";
import { cn } from "@/lib/utils";
import { IconSwitchHorizontal } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function CardImageViewer({
  open,
  onOpenChange,
  view,
  onViewChange,
  capturedImageUrl,
  referenceImageUrl,
  referenceAlt,
  showOcrRegions,
  onShowOcrRegionsChange,
  ocrRegions,
  printingMarks,
  download,
  capturedSideFlip,
  referenceBackImageUrl,
}: CardImageViewerProps) {
  const { t } = useTranslation("cards");
  const [showsReferenceBack, setShowsReferenceBack] = useState(false);
  const showsReference = view === "reference" || !capturedImageUrl;
  const referenceFlip = referenceBackImageUrl
    ? {
        label: showsReferenceBack
          ? t("cardDetailPanel.showFrontSide")
          : t("cardDetailPanel.showBackSide"),
        isFlipped: showsReferenceBack,
        onFlip: () => setShowsReferenceBack(!showsReferenceBack),
      }
    : undefined;
  const shownFlip = showsReference ? referenceFlip : capturedSideFlip;
  const showsRegions = showOcrRegions && !showsReference;
  const views = [
    ...(capturedImageUrl ? [{ key: "scan" as const, label: t("cardDetailPanel.capturedScan") }] : []),
    ...(referenceImageUrl ? [{ key: "reference" as const, label: t("cardDetailPanel.matchedCard") }] : []),
  ];

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) setShowsReferenceBack(false);
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent
        className={cn(
          "sm:max-w-[min(40rem,calc(100%-2rem))] max-h-[calc(100dvh-2rem)] overflow-y-auto",
          showsRegions && "md:max-w-[min(54rem,calc(100%-2rem))]",
        )}
      >
        <DialogHeader className="flex-row items-center justify-between gap-4 pr-8">
          <DialogTitle>
            {showsReference ? t("cardDetailPanel.matchedCard") : t("cardDetailPanel.capturedScan")}
          </DialogTitle>
          <div className="flex items-center gap-1.5 shrink-0">
            {onShowOcrRegionsChange && !showsReference && (
              <label className="flex items-center gap-2 text-xs text-foreground/70">
                {t("cardDetailPanel.showOcrRegions")}
                <Switch
                  size="sm"
                  aria-label={t("cardDetailPanel.showOcrRegions")}
                  checked={showOcrRegions}
                  onCheckedChange={onShowOcrRegionsChange}
                />
              </label>
            )}
            {download && !showsReference && <DownloadScanImageButton {...download} />}
            {shownFlip && (
              <Button
                variant="ghost"
                size="icon"
                aria-label={shownFlip.label}
                aria-pressed={shownFlip.isFlipped}
                onClick={shownFlip.onFlip}
              >
                <IconSwitchHorizontal />
              </Button>
            )}
          </div>
        </DialogHeader>
        {views.length > 1 && (
          <ViewTabs
            items={views}
            value={showsReference ? "reference" : "scan"}
            onChange={onViewChange}
            label={t("cardDetailPanel.imageViewerTabs")}
          />
        )}
        <div className="flex flex-col gap-4 md:gap-2 md:flex-row md:items-start">
          <div className="relative mx-auto h-[min(75dvh,36rem)] max-w-full aspect-[2.5/3.5] shrink-0 rounded-lg overflow-hidden border">
            {showsReference ? (
              <CardImage
                key={showsReferenceBack && referenceBackImageUrl ? "back" : "front"}
                src={(showsReferenceBack && referenceBackImageUrl) || referenceImageUrl || undefined}
                alt={
                  showsReferenceBack && referenceBackImageUrl
                    ? t("cardDetailPanel.backSideAlt", { name: referenceAlt })
                    : referenceAlt
                }
                loading="eager"
              />
            ) : (
              <CapturedImageThumb
                src={capturedImageUrl ?? ""}
                alt={t("cardPicker.scannedAlt")}
              />
            )}
            {showsRegions && (
              <OcrRegionOverlay
                showLabels
                regions={ocrRegions}
                printingMarks={printingMarks}
              />
            )}
          </div>
          {showsRegions && capturedImageUrl && (
            <OcrRegionCrops
              src={capturedImageUrl}
              regions={ocrRegions}
              printingMarks={printingMarks}
              className="min-w-0 md:w-80 md:shrink-0 md:max-h-[min(75dvh,36rem)] md:overflow-y-auto"
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
