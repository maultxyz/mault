import { Badge } from "@/components/ui/badge";
import { useBuildChecklist } from "@/features/build/api/use-build-checklist";
import { useBuildPhases } from "@/features/build/api/use-build-phases";
import { AnchorLinkButton } from "@/components/guide/anchor-link-button";
import { PhaseVideo } from "@/features/build/components/phase-video";
import { GuideChecklistItem } from "@/components/guide/guide-checklist-item";
import { GuideProgress } from "@/components/guide/guide-progress";
import { GuideSectionHeader } from "@/components/guide/guide-section-header";
import { PrintPartImages } from "@/features/build/components/print-part-images";
import { phaseAnchorId, stepAnchorId } from "@/features/build/lib/anchors";
import {
  BUILD_ASSEMBLY_ANCHOR,
  BUILD_OPTIONAL_BADGE_CLASS,
} from "@/lib/constants/build";
import { DISCORD_URL } from "@/lib/constants/links";
import { cn } from "@/lib/utils";
import {
  IconAlertTriangle,
  IconCircleCheckFilled,
  IconVideo,
} from "@tabler/icons-react";
import { Callout } from "@/components/callout";
import { useMemo } from "react";
import { BUILD_STEP_IMAGE_ALT_KEYS } from "@/lib/constants/build";
import { BUILD_STEP_SMALL_IMAGES } from "@/lib/constants/build-step-images";
import { Trans, useTranslation } from "react-i18next";
import { GUIDE_SECTION_CLASS } from "@/lib/constants/guide";

export function BuildAssembly() {
  const { t } = useTranslation("build");
  const { checked, toggle } = useBuildChecklist();
  const PHASES = useBuildPhases();

  const allSteps = useMemo(() => PHASES.flatMap((p) => p.steps), [PHASES]);
  const doneCount = allSteps.filter((s) => checked[s.key]).length;

  return (
    <section
      id={BUILD_ASSEMBLY_ANCHOR}
      className={GUIDE_SECTION_CLASS}
    >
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
        {PHASES.map((phase, i) => {
          const hasVideos = !!phase.video;
          const phaseDone = phase.steps.filter((s) => checked[s.key]).length;
          const phaseComplete = phaseDone === phase.steps.length;
          return (
            <div
              key={phase.key}
              className={cn(
                "flex flex-col gap-4",
                hasVideos && "lg:flex-row lg:items-start",
              )}
            >
              {phase.video && (
                <div className="lg:sticky lg:top-28 lg:w-2/5 lg:shrink-0">
                  <PhaseVideo video={phase.video} />
                </div>
              )}
              <div
                id={phaseAnchorId(phase.key)}
                className="min-w-0 flex-1 scroll-mt-28 rounded-card bg-card"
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
                    {hasVideos && (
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
                <div className="flex flex-col divide-y divide-dashed divide-border px-3 py-2.5 md:px-4">
                  {phase.intro}
                  {phase.steps.map((step, stepIndex) => {
                    const isStepDone = !!checked[step.key];
                    return (
                      <div
                        key={step.key}
                        id={stepAnchorId(step.key)}
                        className="flex scroll-mt-40 flex-col gap-2 py-2.5 first:pt-0 last:pb-0"
                      >
                        <GuideChecklistItem
                          id={step.key}
                          checked={isStepDone}
                          onToggle={() => toggle(step.key)}
                          number={`${i + 1}.${stepIndex + 1}`}
                          details={
                            <>
                              {step.note && (
                                <p className="mt-0.5 max-w-2xl text-sm/relaxed text-foreground/70">
                                  {step.note}
                                </p>
                              )}
                              {step.alert && (
                                <Callout
                                  variant="warning"
                                  icon={IconAlertTriangle}
                                  className="mt-1.5 max-w-2xl px-3 py-2 text-sm/relaxed"
                                >
                                  {step.alert}
                                </Callout>
                              )}
                              {step.modelParts && !isStepDone && (
                                <PrintPartImages parts={step.modelParts} />
                              )}
                              {step.images && step.images.length > 0 && !isStepDone && (
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                  {step.images.map((src) => {
                                    const smallImage =
                                      BUILD_STEP_SMALL_IMAGES[src];
                                    return (
                                      <a
                                        key={src}
                                        href={src}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="block shrink-0 rounded-md"
                                      >
                                        <img
                                          src={smallImage?.src ?? src}
                                          width={smallImage?.width}
                                          height={smallImage?.height}
                                          loading="lazy"
                                          decoding="async"
                                          alt={
                                            BUILD_STEP_IMAGE_ALT_KEYS[src]
                                              ? t(BUILD_STEP_IMAGE_ALT_KEYS[src])
                                              : t("imageAlt.stepPhoto")
                                          }
                                          className="h-20 w-auto rounded-md border object-cover transition-opacity hover:opacity-90 motion-reduce:transition-none sm:h-32 md:h-36"
                                        />
                                      </a>
                                  );
                                })}
                              </div>
                            )}
                          </>
                        }
                        aside={
                          <AnchorLinkButton
                            id={stepAnchorId(step.key)}
                            className="-my-1"
                          />
                        }
                      >
                        {step.text}
                        {step.optional && (
                          <Badge className={BUILD_OPTIONAL_BADGE_CLASS}>
                            {t("optionalBadge")}
                          </Badge>
                        )}
                      </GuideChecklistItem>
                      {step.reference && (
                        <div className="sm:pl-7">{step.reference}</div>
                      )}
                    </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
