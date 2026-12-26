import { GuideChecklistItem } from "@/components/guide/guide-checklist-item";
import { GuideCodeBlock } from "@/components/guide/guide-code-block";
import { GuideSectionHeader } from "@/components/guide/guide-section-header";
import { SelfHostStepExtras } from "@/features/self-host/components/step-extras";
import {
  selfHostChecklistSteps,
  selfHostStepAnchorId,
  selfHostStepKey,
} from "@/features/self-host/lib/sections";
import {
  GUIDE_CURRENT_LIST_STEP_CLASS,
  GUIDE_SECTION_CLASS,
} from "@/lib/constants/guide";
import { MARKETING_INLINE_CODE_CLASS } from "@/lib/constants/marketing-pages";
import type { SelfHostSectionProps } from "@/lib/interfaces/self-host";
import { cn } from "@/lib/utils";
import { IconCircleCheck, IconInfoCircle } from "@tabler/icons-react";
import { Trans, useTranslation } from "react-i18next";

export function SelfHostGuideSection({
  section,
  step,
  checked,
  toggle,
  stepNumbers,
  currentStepKey,
  onCompleteAndAdvance,
}: SelfHostSectionProps) {
  const { t } = useTranslation("selfhost");
  const checklistSteps = selfHostChecklistSteps(section);
  const done = checklistSteps.filter(
    (s) => checked[selfHostStepKey(section.key, s.key)],
  ).length;
  const isPrerequisites = section.kind === "prerequisites";
  const codeComponents = {
    code: <code className={MARKETING_INLINE_CODE_CLASS} />,
  };

  return (
    <section id={section.key} className={GUIDE_SECTION_CLASS}>
      <GuideSectionHeader
        id={section.key}
        step={step}
        eyebrow={t(`sections.${section.key}.label`)}
        heading={t(`sections.${section.key}.title`)}
        aside={
          checklistSteps.length > 0 && (
            <span className="tabular-nums">
              {done}/{checklistSteps.length}
            </span>
          )
        }
      >
        <p className="text-sm/relaxed text-foreground/70">
          {t(`sections.${section.key}.description`)}
        </p>
      </GuideSectionHeader>

      {isPrerequisites ? (
        <ul className="mt-5 flex max-w-3xl flex-col gap-3 rounded-lg border bg-card p-4">
          {section.steps.map((s) => (
            <li key={s.key} className="flex gap-2.5">
              <IconCircleCheck
                aria-hidden
                className="mt-0.5 size-4 shrink-0 text-primary"
              />
              <div className="min-w-0 flex-1 text-sm/relaxed">
                <Trans
                  t={t}
                  i18nKey={`sections.${section.key}.steps.${s.key}.text`}
                  components={codeComponents}
                />
                {s.code && <GuideCodeBlock code={s.code} />}
                <SelfHostStepExtras sectionKey={section.key} step={s} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <ol className="mt-5 divide-y overflow-hidden rounded-lg border bg-card">
          {section.steps.map((s) => {
            const key = selfHostStepKey(section.key, s.key);
            if (s.kind === "info") {
              return (
                <li key={key} className="flex gap-2.5 p-3 md:p-4">
                  <IconInfoCircle
                    aria-hidden
                    className="mt-0.5 size-4 shrink-0 text-foreground/70"
                  />
                  <div className="min-w-0 max-w-3xl flex-1 text-sm/relaxed">
                    <Trans
                      t={t}
                      i18nKey={`sections.${section.key}.steps.${s.key}.text`}
                      components={codeComponents}
                    />
                    {s.code && <GuideCodeBlock code={s.code} />}
                    {s.hasNote && (
                      <p className="mt-1 text-foreground/70">
                        <Trans
                          t={t}
                          i18nKey={`sections.${section.key}.steps.${s.key}.note`}
                          components={codeComponents}
                        />
                      </p>
                    )}
                  </div>
                </li>
              );
            }
            const isCurrent = key === currentStepKey;
            return (
              <li
                key={key}
                id={selfHostStepAnchorId(key)}
                aria-current={isCurrent ? "step" : undefined}
                className={cn(
                  "scroll-mt-28 p-3 md:p-4",
                  isCurrent && GUIDE_CURRENT_LIST_STEP_CLASS,
                )}
              >
                <GuideChecklistItem
                  id={key}
                  checked={!!checked[key]}
                  onToggle={() => toggle(key)}
                  number={stepNumbers[key]}
                  isCurrent={isCurrent}
                  onCompleteAndAdvance={() => onCompleteAndAdvance(key)}
                  description={
                    <Trans
                      t={t}
                      i18nKey={`sections.${section.key}.steps.${s.key}.text`}
                      components={codeComponents}
                    />
                  }
                  details={
                    !checked[key] && (
                      <>
                        {s.code && <GuideCodeBlock code={s.code} />}
                        <SelfHostStepExtras sectionKey={section.key} step={s} />
                      </>
                    )
                  }
                >
                  {t(`sections.${section.key}.steps.${s.key}.title`)}
                </GuideChecklistItem>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
