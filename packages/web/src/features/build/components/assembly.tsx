import { AnchorLinkButton } from "@/components/guide/anchor-link-button";
import { GuideCompletionPanel } from "@/components/guide/guide-completion-panel";
import { GuideProgress } from "@/components/guide/guide-progress";
import { GuideSectionHeader } from "@/components/guide/guide-section-header";
import { Button } from "@/components/ui/button";
import { useBuildChecklist } from "@/features/build/api/use-build-checklist";
import { useBuildPhases } from "@/features/build/api/use-build-phases";
import { BuildPrintQueueRow } from "@/features/build/components/build-print-queue-row";
import { BuildStepRow } from "@/features/build/components/build-step-row";
import { PhaseVideo } from "@/features/build/components/phase-video";
import {
  phaseAnchorId,
  phaseVideoAnchorId,
  stepAnchorId,
} from "@/features/build/lib/anchors";
import { buildStepNumbers } from "@/features/build/lib/build-step-numbers";
import { phaseVideoChapterForStep } from "@/features/build/lib/phase-video-chapters";
import { useGuideStepFlow } from "@/hooks/use-guide-step-flow";
import {
  BUILD_ASSEMBLY_ANCHOR,
  BUILD_COMPLETION_ANCHOR,
} from "@/lib/constants/build";
import { GUIDE_SECTION_CLASS } from "@/lib/constants/guide";
import { DISCORD_URL } from "@/lib/constants/links";
import type {
  BuildVideoChapter,
  PhaseVideoSelection,
} from "@/lib/interfaces/build";
import { cn } from "@/lib/utils";
import {
  IconBrandDiscord,
  IconCircleCheckFilled,
  IconExternalLink,
  IconVideo,
} from "@tabler/icons-react";
import { useMemo, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function BuildAssembly() {
  const { t } = useTranslation("build");
  const { t: tCommon } = useTranslation("common");
  const { checked, toggle } = useBuildChecklist();
  const phases = useBuildPhases();
  const [videoSelections, setVideoSelections] = useState<
    Record<string, PhaseVideoSelection>
  >({});

  const allSteps = useMemo(() => phases.flatMap((p) => p.steps), [phases]);
  const orderedStepKeys = useMemo(
    () => allSteps.map((step) => step.key),
    [allSteps],
  );
  const stepNumbers = useMemo(() => buildStepNumbers(phases), [phases]);
  const { currentStepKey, doneCount, completeAndAdvance } = useGuideStepFlow({
    orderedStepKeys,
    checked,
    toggle,
    stepAnchorId,
    completionAnchorId: BUILD_COMPLETION_ANCHOR,
  });
  const isComplete = allSteps.length > 0 && doneCount === allSteps.length;

  const selectChapter = (
    phaseKey: string,
    chapter: BuildVideoChapter,
    shouldRevealVideo: boolean,
  ) => {
    setVideoSelections((previous) => ({
      ...previous,
      [phaseKey]: { chapterKey: chapter.key, isAutoplaying: true },
    }));
    if (!shouldRevealVideo) return;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    document.getElementById(phaseVideoAnchorId(phaseKey))?.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "nearest",
    });
  };

  return (
    <section id={BUILD_ASSEMBLY_ANCHOR} className={GUIDE_SECTION_CLASS}>
      <GuideSectionHeader
        id={BUILD_ASSEMBLY_ANCHOR}
        step="03"
        eyebrow={t("hero.nav.assembly")}
        heading={t("assembly.heading")}
      >
        <p className="max-w-md text-sm/relaxed text-foreground/70">
          {t("assembly.description")}
        </p>
      </GuideSectionHeader>
      <p className="mt-1 max-w-md text-sm/relaxed text-foreground/70">
        <Trans
          t={t}
          i18nKey="assembly.helpText"
          components={{
            a: (
              <a
                href={DISCORD_URL}
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-2 hover:text-foreground"
              />
            ),
          }}
        />
      </p>

      <div className="mt-4">
        <GuideProgress
          label={t("assembly.progress.stepsCount", {
            done: doneCount,
            total: allSteps.length,
          })}
          done={doneCount}
          total={allSteps.length}
        />
      </div>

      <div className="mt-4 flex flex-col gap-4">
        {phases.map((phase, i) => {
          const phaseDone = phase.steps.filter((s) => checked[s.key]).length;
          const phaseComplete = phaseDone === phase.steps.length;
          const isPrintQueue = phase.layout === "printQueue";
          const videoSelection = videoSelections[phase.key];
          return (
            <div
              key={phase.key}
              className={cn(
                "flex flex-col gap-4",
                phase.video && "lg:flex-row lg:items-start",
              )}
            >
              {phase.video && (
                <div className="lg:sticky lg:top-28 lg:w-2/5 lg:shrink-0">
                  <PhaseVideo
                    id={phaseVideoAnchorId(phase.key)}
                    video={phase.video}
                    activeChapterKey={
                      videoSelection?.chapterKey ?? phase.video.chapters[0].key
                    }
                    isAutoplaying={videoSelection?.isAutoplaying ?? false}
                    onSelectChapter={(chapter) =>
                      selectChapter(phase.key, chapter, false)
                    }
                  />
                </div>
              )}
              <div
                id={phaseAnchorId(phase.key)}
                className="@container min-w-0 flex-1 scroll-mt-28 rounded-card bg-card"
              >
                <div className="group/anchor sticky top-24 z-10 flex items-center gap-2.5 rounded-t-card border-b bg-card px-3 py-2 md:px-4">
                  <span className="grid size-7 shrink-0 place-items-center rounded-md bg-primary/10 font-heading text-sm font-semibold text-primary tabular-nums dark:bg-primary/20 dark:text-primary-foreground">
                    <span className="sr-only">
                      {t("assembly.phaseLabel", {
                        n: String(i + 1).padStart(2, "0"),
                      })}
                    </span>
                    <span aria-hidden>{i + 1}</span>
                  </span>
                  <h3 className="min-w-0 truncate font-heading text-sm font-semibold md:text-base">
                    {phase.title}
                  </h3>
                  <AnchorLinkButton id={phaseAnchorId(phase.key)} />
                  <div className="ml-auto flex shrink-0 items-center gap-2.5 text-foreground/70">
                    {phase.video && (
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
                        onCompleteAndAdvance={() => completeAndAdvance(step.key)}
                      />
                    ) : (
                      <BuildStepRow
                        key={step.key}
                        step={step}
                        number={stepNumbers[step.key]}
                        isChecked={!!checked[step.key]}
                        isCurrent={step.key === currentStepKey}
                        onToggle={() => toggle(step.key)}
                        onCompleteAndAdvance={() => completeAndAdvance(step.key)}
                        videoChapter={phaseVideoChapterForStep(phase, step.key)}
                        onWatchChapter={(chapter) =>
                          selectChapter(phase.key, chapter, true)
                        }
                      />
                    ),
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <GuideCompletionPanel
        id={BUILD_COMPLETION_ANCHOR}
        isComplete={isComplete}
        title={t("assembly.complete.title")}
        description={t("assembly.complete.description")}
        actions={
          <>
            <Button nativeButton={false} render={<Link to="/app/home" />}>
              {t("assembly.complete.openApp")}
            </Button>
            <Button
              variant="outline"
              nativeButton={false}
              render={
                <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" />
              }
            >
              <IconBrandDiscord />
              {t("assembly.complete.discord")}
              <IconExternalLink />
              <span className="sr-only">
                {tCommon("publicNav.opensInNewTab")}
              </span>
            </Button>
          </>
        }
      />
    </section>
  );
}
