import { AnchorLinkButton } from "@/components/guide/anchor-link-button";
import { Button } from "@/components/ui/button";
import { BuildPrintQueueRow } from "@/features/build/components/build-print-queue-row";
import { BuildStepRow } from "@/features/build/components/build-step-row";
import { PhaseVideo } from "@/features/build/components/phase-video";
import {
  phaseAnchorId,
  phaseVideoAnchorId,
  stepAnchorId,
} from "@/features/build/lib/anchors";
import { phaseVideoChapterForStep } from "@/features/build/lib/phase-video-chapters";
import {
  requestDocumentFullScreen,
  useFullScreenOverlay,
} from "@/hooks/use-full-screen-overlay";
import { BUILD_WATCH_WITH_STEPS_HEADER_OFFSET_PX } from "@/lib/constants/build";
import type { BuildPhaseSectionProps } from "@/lib/interfaces/build";
import { cn } from "@/lib/utils";
import {
  IconArrowsMaximize,
  IconArrowsMinimize,
  IconCircleCheckFilled,
  IconVideo,
} from "@tabler/icons-react";
import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

export function BuildPhaseSection({
  phase,
  index,
  checked,
  toggle,
  currentStepKey,
  stepNumbers,
  onCompleteAndAdvance,
  videoSelection,
  onSelectChapter,
}: BuildPhaseSectionProps) {
  const { t } = useTranslation("build");
  const containerRef = useRef<HTMLDivElement>(null);
  const stepsPanelRef = useRef<HTMLDivElement>(null);
  const [isWatchingWithSteps, setIsWatchingWithSteps] = useState(false);
  const closeWatchingWithSteps = useCallback(
    () => setIsWatchingWithSteps(false),
    [],
  );
  useFullScreenOverlay({
    containerRef,
    isOpen: isWatchingWithSteps,
    onClose: closeWatchingWithSteps,
  });

  const phaseDone = phase.steps.filter((s) => checked[s.key]).length;
  const phaseComplete = phaseDone === phase.steps.length;
  const isPrintQueue = phase.layout === "printQueue";
  const currentStepInPhase = phase.steps.find(
    (step) => step.key === currentStepKey,
  );

  const openWatchingWithSteps = () => {
    requestDocumentFullScreen();
    setIsWatchingWithSteps(true);
    requestAnimationFrame(() => {
      const panel = stepsPanelRef.current;
      const currentStep = currentStepInPhase
        ? document.getElementById(stepAnchorId(currentStepInPhase.key))
        : null;
      if (!panel) return;
      panel.scrollTop = currentStep
        ? currentStep.offsetTop -
          panel.offsetTop -
          BUILD_WATCH_WITH_STEPS_HEADER_OFFSET_PX
        : 0;
    });
  };

  const watchToggle = phase.video && (
    <Button
      type="button"
      variant={isWatchingWithSteps ? "outline" : "default"}
      size="marketing"
      onClick={
        isWatchingWithSteps ? closeWatchingWithSteps : openWatchingWithSteps
      }
    >
      {isWatchingWithSteps ? <IconArrowsMinimize /> : <IconArrowsMaximize />}
      {t(
        isWatchingWithSteps
          ? "assembly.watchWithSteps.close"
          : "assembly.watchWithSteps.open",
      )}
    </Button>
  );

  return (
    <div
      ref={containerRef}
      role={isWatchingWithSteps ? "dialog" : undefined}
      aria-modal={isWatchingWithSteps ? true : undefined}
      aria-label={
        isWatchingWithSteps
          ? t("assembly.watchWithSteps.label", { phase: phase.title })
          : undefined
      }
      tabIndex={isWatchingWithSteps ? -1 : undefined}
      className={cn(
        isWatchingWithSteps
          ? "fixed inset-0 z-50 flex flex-col bg-background outline-none lg:flex-row"
          : cn("flex flex-col gap-4", phase.video && "lg:flex-row lg:items-start"),
      )}
    >
      {phase.video && (
        <div
          className={cn(
            isWatchingWithSteps
              ? "flex shrink-0 flex-col gap-2 border-b p-3 md:p-4 lg:min-w-0 lg:flex-1 lg:justify-center lg:overflow-y-auto lg:border-b-0 lg:p-6"
              : "lg:sticky lg:top-28 lg:w-2/5 lg:shrink-0",
          )}
        >
          {!isWatchingWithSteps && (
            <p className="mb-2 text-sm/relaxed text-foreground/70">
              {t("assembly.watchWithSteps.hint")}
            </p>
          )}
          <PhaseVideo
            id={phaseVideoAnchorId(phase.key)}
            video={phase.video}
            activeChapterKey={
              videoSelection?.chapterKey ?? phase.video.chapters[0].key
            }
            isAutoplaying={videoSelection?.isAutoplaying ?? false}
            onSelectChapter={(chapter) => onSelectChapter(chapter, false)}
            className={cn(
              isWatchingWithSteps &&
                "mx-auto w-full lg:max-w-[calc((100dvh-9rem)*16/9)]",
            )}
            actions={watchToggle}
          />
        </div>
      )}
      <div
        id={phaseAnchorId(phase.key)}
        ref={stepsPanelRef}
        className={cn(
          "@container min-w-0 bg-card",
          isWatchingWithSteps
            ? "min-h-0 flex-1 overflow-y-auto overscroll-contain lg:w-md lg:flex-none lg:border-l xl:w-lg"
            : "flex-1 scroll-mt-28 rounded-card",
        )}
      >
        <div
          className={cn(
            "group/anchor sticky z-10 flex items-center gap-2.5 border-b bg-card px-3 py-2 md:px-4",
            isWatchingWithSteps ? "top-0" : "top-24 rounded-t-card",
          )}
        >
          <span className="grid size-7 shrink-0 place-items-center rounded-md bg-primary/10 font-heading text-sm font-semibold text-primary tabular-nums dark:bg-primary/20 dark:text-primary-foreground">
            <span className="sr-only">
              {t("assembly.phaseLabel", {
                n: String(index + 1).padStart(2, "0"),
              })}
            </span>
            <span aria-hidden>{index + 1}</span>
          </span>
          <h3 className="min-w-0 truncate font-heading text-sm font-semibold md:text-base">
            {phase.title}
          </h3>
          {!isWatchingWithSteps && <AnchorLinkButton id={phaseAnchorId(phase.key)} />}
          <div className="ml-auto flex shrink-0 items-center gap-2.5 text-foreground/70">
            {phase.video && !isWatchingWithSteps && (
              <IconVideo
                className="size-4"
                role="img"
                aria-label={t("assembly.hasVideoAria")}
              />
            )}
            <span className="flex items-center gap-1.5 font-heading text-sm tabular-nums">
              {phaseComplete && (
                <IconCircleCheckFilled
                  aria-hidden
                  className="size-4 text-success-foreground"
                />
              )}
              {phaseDone}/{phase.steps.length}
            </span>
            {isWatchingWithSteps && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t("assembly.watchWithSteps.close")}
                onClick={closeWatchingWithSteps}
              >
                <IconArrowsMinimize />
              </Button>
            )}
          </div>
        </div>
        <div
          className={cn(
            "flex flex-col divide-y divide-dashed divide-border px-3 md:px-4",
            isPrintQueue ? "py-1.5" : "py-1",
          )}
        >
          {phase.intro && <div className="py-3">{phase.intro}</div>}
          {phase.steps.map((step) =>
            isPrintQueue ? (
              <BuildPrintQueueRow
                key={step.key}
                step={step}
                number={stepNumbers[step.key]}
                isChecked={!!checked[step.key]}
                isCurrent={step.key === currentStepKey}
                onToggle={() => toggle(step.key)}
                onCompleteAndAdvance={() => onCompleteAndAdvance(step.key)}
              />
            ) : (
              <BuildStepRow
                key={step.key}
                step={step}
                number={stepNumbers[step.key]}
                isChecked={!!checked[step.key]}
                isCurrent={step.key === currentStepKey}
                onToggle={() => toggle(step.key)}
                onCompleteAndAdvance={() => onCompleteAndAdvance(step.key)}
                videoChapter={phaseVideoChapterForStep(phase, step.key)}
                onWatchChapter={(chapter) =>
                  onSelectChapter(chapter, !isWatchingWithSteps)
                }
              />
            ),
          )}
        </div>
      </div>
    </div>
  );
}
