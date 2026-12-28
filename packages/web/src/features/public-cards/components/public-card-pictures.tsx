import { CardImage } from "@/components/card-image";
import { ScanPhoto } from "@/components/scan-photo";
import { CardImageViewer } from "@/features/cards/components/card-image-viewer";
import { DownloadScanImageButton } from "@/features/cards/components/download-scan-image-button";
import { loadPublicScanImageDownload } from "@/features/public-cards/api/public-cards";
import type { CardImageViewerView } from "@/lib/interfaces/cards";
import type { PublicCardPictureKind, PublicCardPicturesProps } from "@/lib/interfaces/public-cards";
import { cn } from "@/lib/utils";
import { scanImageDownloadFileName, type ScanImageSide } from "@magic-vault/shared";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function PublicCardPictures({ source, detail }: PublicCardPicturesProps) {
  const { t } = useTranslation("cards");
  const [shownKind, setShownKind] = useState<PublicCardPictureKind>("reference");
  const [viewerOpen, setViewerOpen] = useState(false);
  const { card } = detail;
  const referenceUrl = card.image?.normal || card.image?.small || null;
  const pictures = [
    { kind: "reference" as const, label: t("publicBrowse.referenceImage"), url: referenceUrl },
    { kind: "front" as const, label: t("publicBrowse.scanPhoto"), url: detail.scanImageUrl },
    { kind: "back" as const, label: t("publicBrowse.scanPhotoBack"), url: detail.backScanImageUrl },
  ].filter((picture) => !!picture.url);
  const shown = pictures.find((picture) => picture.kind === shownKind) ?? pictures[0];
  const scanSide: ScanImageSide = shown?.kind === "back" ? "back" : "front";
  const scanUrl = scanSide === "back" ? detail.backScanImageUrl : detail.scanImageUrl;
  const viewerView: CardImageViewerView =
    !shown || shown.kind === "reference" ? "reference" : "scan";
  const download = {
    loadImage: () => loadPublicScanImageDownload(source, detail.scanId, scanSide),
    fileName: scanImageDownloadFileName(card.name, scanSide),
  };

  if (!shown) {
    return (
      <div className="aspect-[2.5/3.5] w-full overflow-hidden rounded-xl">
        <CardImage src={undefined} alt="" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <CardImageViewer
        open={viewerOpen}
        onOpenChange={setViewerOpen}
        view={viewerView}
        onViewChange={(view) => setShownKind(view === "reference" ? "reference" : scanSide)}
        capturedImageUrl={scanUrl}
        referenceImageUrl={referenceUrl}
        referenceAlt={card.name}
        download={scanUrl ? download : undefined}
        showOcrRegions={false}
      />
      <button
        type="button"
        onClick={() => setViewerOpen(true)}
        aria-label={`${card.name}, ${shown.label}: ${t("cardDetailPanel.enlargeImage")}`}
        className="relative aspect-[2.5/3.5] w-full cursor-zoom-in overflow-hidden rounded-xl bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        {shown.kind === "reference" ? (
          <CardImage
            src={referenceUrl ?? undefined}
            placeholderSrc={card.image?.small}
            alt={card.name}
            loading="eager"
          />
        ) : (
          <ScanPhoto
            src={shown.url ?? ""}
            alt={
              shown.kind === "back"
                ? t("cardDetailPanel.capturedBackSideAlt")
                : t("cardPicker.scannedAlt")
            }
          />
        )}
      </button>
      {pictures.length > 1 && (
        <div className="flex items-end gap-1.5">
          <div role="group" aria-label={t("publicBrowse.pictures")} className="flex gap-1.5">
            {pictures.map((picture) => (
              <button
                key={picture.kind}
                type="button"
                aria-pressed={picture.kind === shown.kind}
                aria-label={picture.label}
                title={picture.label}
                onClick={() => setShownKind(picture.kind)}
                className={cn(
                  "aspect-[2.5/3.5] w-12 cursor-pointer overflow-hidden rounded-md border-2 outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  picture.kind === shown.kind ? "border-primary" : "border-border",
                )}
              >
                {picture.kind === "reference" ? (
                  <CardImage src={card.image?.small || referenceUrl || undefined} alt="" />
                ) : (
                  <ScanPhoto src={picture.url ?? ""} alt="" />
                )}
              </button>
            ))}
          </div>
          {shown.kind !== "reference" && (
            <div className="ml-auto">
              <DownloadScanImageButton {...download} />
            </div>
          )}
        </div>
      )}
      {pictures.length > 1 && <p className="text-xs text-foreground/70">{shown.label}</p>}
    </div>
  );
}
