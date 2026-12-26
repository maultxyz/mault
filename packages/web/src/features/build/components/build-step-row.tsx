import { Callout } from "@/components/callout";
import { AnchorLinkButton } from "@/components/guide/anchor-link-button";
import { GuideChecklistItem } from "@/components/guide/guide-checklist-item";
import { GuidePhotoGallery } from "@/components/guide/guide-photo-gallery";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BuildStepDownloadButton } from "@/features/build/components/build-step-download-button";
import { PrintPartImages } from "@/features/build/components/print-part-images";
import { stepAnchorId } from "@/features/build/lib/anchors";
import { formatVideoTimestamp } from "@/features/build/lib/build-phases";
import { buildStepPhotos } from "@/features/build/lib/build-step-photos";
import { BUILD_OPTIONAL_BADGE_CLASS } from "@/lib/constants/build";
import { GUIDE_CURRENT_STEP_CLASS } from "@/lib/constants/guide";
import type { BuildStepRowProps } from "@/lib/interfaces/build";
import { cn } from "@/lib/utils";
import {
  IconAlertTriangle,
  IconPackage,
  IconPlayerPlay,
} from "@tabler/icons-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

export function BuildStepRow({
  step,
  number,
  isChecked,
  isCurrent,
  onToggle,
  onCompleteAndAdvance,
  videoChapter,
  onWatchChapter,
}: BuildStepRowProps) {
  const { t } = useTranslation("build");
  const photos = useMemo(
    () => buildStepPhotos(step.images ?? [], t),
    [step.images, t],
  );
  const hasMedia = !isChecked && (photos.length > 0 || !!step.modelParts);

  return (
    <div
      id={stepAnchorId(step.key)}
      aria-current={isCurrent ? "step" : undefined}
      className={cn(
        "flex scroll-mt-40 flex-col gap-2 py-3",
        isCurrent && GUIDE_CURRENT_STEP_CLASS,
      )}
    >
      <div
        className={cn(
          "grid grid-cols-1 gap-2",
          hasMedia &&
            "@xl:grid-cols-[minmax(0,1fr)_minmax(0,14rem)] @xl:gap-4 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] @4xl:gap-6",
        )}
      >
        <GuideChecklistItem
          id={step.key}
          checked={isChecked}
          onToggle={onToggle}
          number={number}
          isCurrent={isCurrent}
          onCompleteAndAdvance={onCompleteAndAdvance}
          description={step.text}
          details={
            !isChecked && (
              <>
                {step.download && (
                  <BuildStepDownloadButton
                    download={step.download}
                    className="mt-2"
                  />
                )}
                {step.needs && (
                  <p className="mt-1.5 flex max-w-2xl items-start gap-1.5 text-sm/relaxed">
                    <IconPackage
                      aria-hidden
                      className="mt-0.5 size-4 shrink-0 text-foreground/70"
                    />
                    <span>
                      <span className="font-medium">
                        {t("assembly.needsLabel")}
                      </span>{" "}
                      <span className="text-foreground/70">{step.needs}</span>
                    </span>
                  </p>
                )}
                {step.note && (
                  <p className="mt-1.5 max-w-2xl text-sm/relaxed text-foreground/70">
                    {step.note}
                  </p>
                )}
                {step.alert && (
                  <Callout
                    variant="warning"
                    icon={IconAlertTriangle}
                    className="mt-2 max-w-2xl px-3 py-2 text-sm/relaxed"
                  >
                    {step.alert}
                  </Callout>
                )}
                {videoChapter && onWatchChapter && (
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-2 max-w-full"
                    onClick={() => onWatchChapter(videoChapter)}
                  >
                    <IconPlayerPlay />
                    <span className="min-w-0 truncate">
                      {t("assembly.watchChapter", {
                        chapter: t(`assembly.videoChapters.${videoChapter.key}`),
                      })}
                    </span>
                    <span className="font-mono text-foreground/70">
                      {formatVideoTimestamp(videoChapter.startSeconds)}
                    </span>
                  </Button>
                )}
              </>
            )
          }
          aside={
            <AnchorLinkButton id={stepAnchorId(step.key)} className="-my-1" />
          }
        >
          {step.title}
          {step.optional && (
            <Badge className={BUILD_OPTIONAL_BADGE_CLASS}>
              {t("optionalBadge")}
            </Badge>
          )}
        </GuideChecklistItem>
        {hasMedia && (
          <div className="flex flex-col gap-1.5 sm:pl-7 @xl:items-end @xl:pl-0">
            {step.modelParts && <PrintPartImages parts={step.modelParts} />}
            <GuidePhotoGallery
              photos={photos}
              className="@xl:justify-end"
              thumbnailClassName="@xl:h-24 @4xl:h-36"
            />
          </div>
        )}
      </div>
      {step.reference && <div className="sm:pl-7">{step.reference}</div>}
    </div>
  );
}
