import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import type { GuidePhotoGalleryProps } from "@/lib/interfaces/guide";
import { cn } from "@/lib/utils";
import {
  IconChevronLeft,
  IconChevronRight,
  IconExternalLink,
} from "@tabler/icons-react";
import type { KeyboardEvent } from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function GuidePhotoGallery({
  photos,
  className,
  thumbnailClassName,
}: GuidePhotoGalleryProps) {
  const { t } = useTranslation("common");
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  if (photos.length === 0) return null;

  const openPhoto = openIndex === null ? null : photos[openIndex];
  const hasSeveralPhotos = photos.length > 1;
  const showPhotoAt = (index: number) =>
    setOpenIndex((index + photos.length) % photos.length);

  const handleKeyDown = (event: KeyboardEvent) => {
    if (openIndex === null || !hasSeveralPhotos) return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      showPhotoAt(openIndex + 1);
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      showPhotoAt(openIndex - 1);
    }
  };

  return (
    <>
      <div className={cn("flex flex-wrap gap-1.5", className)}>
        {photos.map((photo, index) => (
          <button
            key={photo.src}
            type="button"
            onClick={() => setOpenIndex(index)}
            aria-label={t("guide.photos.open", { photo: photo.alt })}
            className="block shrink-0 rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <img
              src={photo.thumbnailSrc}
              width={photo.width}
              height={photo.height}
              loading="lazy"
              decoding="async"
              alt=""
              className={cn(
                "h-20 w-auto rounded-md border object-cover transition-opacity hover:opacity-90 motion-reduce:transition-none sm:h-32 md:h-36",
                thumbnailClassName,
              )}
            />
          </button>
        ))}
      </div>
      <Dialog
        open={openPhoto !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setOpenIndex(null);
        }}
      >
        <DialogContent className="sm:max-w-4xl" onKeyDown={handleKeyDown}>
          {openPhoto && openIndex !== null && (
            <>
              <DialogTitle className="pr-8">{openPhoto.alt}</DialogTitle>
              <DialogDescription className="sr-only">
                {t("guide.photos.position", {
                  current: openIndex + 1,
                  total: photos.length,
                })}
              </DialogDescription>
              <img
                src={openPhoto.src}
                alt={openPhoto.alt}
                className="mx-auto max-h-[70vh] w-auto max-w-full rounded-lg object-contain"
              />
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                {hasSeveralPhotos ? (
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label={t("guide.photos.previous")}
                      onClick={() => showPhotoAt(openIndex - 1)}
                    >
                      <IconChevronLeft />
                    </Button>
                    <span className="min-w-14 text-center text-sm text-foreground/70 tabular-nums">
                      {t("guide.photos.position", {
                        current: openIndex + 1,
                        total: photos.length,
                      })}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label={t("guide.photos.next")}
                      onClick={() => showPhotoAt(openIndex + 1)}
                    >
                      <IconChevronRight />
                    </Button>
                  </div>
                ) : (
                  <span />
                )}
                <Button
                  variant="ghost"
                  nativeButton={false}
                  render={
                    <a href={openPhoto.src} target="_blank" rel="noopener noreferrer" />
                  }
                >
                  <IconExternalLink />
                  {t("guide.photos.openFullSize")}
                  <span className="sr-only">{t("publicNav.opensInNewTab")}</span>
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
