import { GuideCompletionPanel } from "@/components/guide/guide-completion-panel";
import { GuideProgress } from "@/components/guide/guide-progress";
import { GuideSectionHeader } from "@/components/guide/guide-section-header";
import { Button } from "@/components/ui/button";
import { useBuildChecklist } from "@/features/build/api/use-build-checklist";
import { useBuildPhases } from "@/features/build/api/use-build-phases";
import { BuildPhaseSection } from "@/features/build/components/build-phase-section";
import { phaseVideoAnchorId, stepAnchorId } from "@/features/build/lib/anchors";
import { buildStepNumbers } from "@/features/build/lib/build-step-numbers";
import { useGuideStepFlow } from "@/hooks/use-guide-step-flow";
import {
  BUILD_ASSEMBLY_ANCHOR,
  BUILD_COMPLETION_ANCHOR,
} from "@/lib/constants/build";
import {
  GUIDE_SECTION_CLASS,
  GUIDE_SECTION_DESCRIPTION_CLASS,
} from "@/lib/constants/guide";
import { DISCORD_URL } from "@/lib/constants/links";
import type {
  BuildVideoChapter,
  PhaseVideoSelection,
} from "@/lib/interfaces/build";
import { cn } from "@/lib/utils";
import { IconBrandDiscord, IconExternalLink } from "@tabler/icons-react";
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
        step={3}
        heading={t("assembly.heading")}
      >
        <p className={GUIDE_SECTION_DESCRIPTION_CLASS}>
          {t("assembly.description")}
        </p>
      </GuideSectionHeader>
      <p className={cn(GUIDE_SECTION_DESCRIPTION_CLASS, "mt-3")}>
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

      <div className="mt-6 flex flex-col gap-8 md:gap-12">
        {phases.map((phase, index) => (
          <BuildPhaseSection
            key={phase.key}
            phase={phase}
            index={index}
            checked={checked}
            toggle={toggle}
            currentStepKey={currentStepKey}
            stepNumbers={stepNumbers}
            onCompleteAndAdvance={completeAndAdvance}
            videoSelection={videoSelections[phase.key]}
            onSelectChapter={(chapter, shouldRevealVideo) =>
              selectChapter(phase.key, chapter, shouldRevealVideo)
            }
          />
        ))}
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
