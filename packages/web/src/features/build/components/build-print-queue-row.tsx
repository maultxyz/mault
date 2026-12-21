import { Callout } from "@/components/callout";
import { AnchorLinkButton } from "@/components/guide/anchor-link-button";
import { GuideChecklistItem } from "@/components/guide/guide-checklist-item";
import { GuidePhotoGallery } from "@/components/guide/guide-photo-gallery";
import { Button } from "@/components/ui/button";
import { BuildStepDownloadButton } from "@/features/build/components/build-step-download-button";
import { PrintPartImages } from "@/features/build/components/print-part-images";
import { stepAnchorId } from "@/features/build/lib/anchors";
import { buildStepPhotos } from "@/features/build/lib/build-step-photos";
import { GUIDE_CURRENT_STEP_CLASS } from "@/lib/constants/guide";
import type { BuildPrintQueueRowProps } from "@/lib/interfaces/build";
import { cn } from "@/lib/utils";
import { IconAlertTriangle, IconChevronDown } from "@tabler/icons-react";
import { useId, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

export function BuildPrintQueueRow({
  step,
  number,
  isChecked,
  isCurrent,
  onToggle,
  onCompleteAndAdvance,
}: BuildPrintQueueRowProps) {
  const { t } = useTranslation("build");
  const detailsId = useId();
  const [isExpandedByUser, setIsExpandedByUser] = useState<boolean | null>(
    null,
  );
  const photos = useMemo(
    () => buildStepPhotos(step.images ?? [], t),
    [step.images, t],
  );
  const isExpanded =
    isExpandedByUser ?? (!isChecked && (isCurrent || !!step.reference));

  return (
    <div
      id={stepAnchorId(step.key)}
      aria-current={isCurrent ? "step" : undefined}
      className={cn(
        "flex scroll-mt-40 flex-col gap-2 py-2",
        isCurrent && GUIDE_CURRENT_STEP_CLASS,
      )}
    >
      <GuideChecklistItem
        id={step.key}
        checked={isChecked}
        onToggle={onToggle}
        number={number}
        isCurrent={isCurrent}
        onCompleteAndAdvance={onCompleteAndAdvance}
        details={
          isExpanded && (
            <div id={detailsId} className="mt-1.5 flex flex-col gap-2">
              <div className="max-w-2xl text-sm/relaxed">{step.text}</div>
              {step.download && (
                <BuildStepDownloadButton download={step.download} />
              )}
              {step.note && (
                <p className="max-w-2xl text-sm/relaxed text-foreground/70">
                  {step.note}
                </p>
              )}
              {step.alert && (
                <Callout
                  variant="warning"
                  icon={IconAlertTriangle}
                  className="max-w-2xl px-3 py-2 text-sm/relaxed"
                >
                  {step.alert}
                </Callout>
              )}
              {step.modelParts && (
                <div className="sm:hidden">
                  <PrintPartImages parts={step.modelParts} />
                </div>
              )}
              <GuidePhotoGallery photos={photos} />
            </div>
          )
        }
        aside={
          <div className="flex shrink-0 items-start gap-1.5">
            {step.modelParts && (
              <div className="max-sm:hidden">
                <PrintPartImages parts={step.modelParts} size="thumbnail" />
              </div>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-expanded={isExpanded}
              aria-controls={isExpanded ? detailsId : undefined}
              aria-label={t(
                isExpanded
                  ? "assembly.printQueue.hideDetails"
                  : "assembly.printQueue.showDetails",
                { step: step.title },
              )}
              onClick={() => setIsExpandedByUser(!isExpanded)}
              className="text-foreground/70"
            >
              <IconChevronDown
                className={cn(
                  "transition-transform motion-reduce:transition-none",
                  isExpanded && "rotate-180",
                )}
              />
            </Button>
            <AnchorLinkButton id={stepAnchorId(step.key)} />
          </div>
        }
      >
        {step.title}
      </GuideChecklistItem>
      {isExpanded && step.reference && (
        <div className="sm:pl-7">{step.reference}</div>
      )}
    </div>
  );
}
