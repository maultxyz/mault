import { Button } from "@/components/ui/button";
import { MARKETING_INLINE_CODE_CLASS } from "@/lib/constants/marketing-pages";
import type { SelfHostStepExtrasProps } from "@/lib/interfaces/self-host";
import { cn } from "@/lib/utils";
import { IconChevronDown, IconCircleCheck } from "@tabler/icons-react";
import { useId, useState } from "react";
import { Trans, useTranslation } from "react-i18next";

export function SelfHostStepExtras({ sectionKey, step }: SelfHostStepExtrasProps) {
  const { t } = useTranslation("selfhost");
  const troubleshootingId = useId();
  const [isTroubleshootingOpen, setIsTroubleshootingOpen] = useState(false);
  const stepPath = `sections.${sectionKey}.steps.${step.key}`;
  const codeComponents = {
    code: <code className={MARKETING_INLINE_CODE_CLASS} />,
  };

  return (
    <>
      {step.hasExpectedResult && (
        <p className="mt-2 flex max-w-2xl items-start gap-1.5 text-sm/relaxed">
          <IconCircleCheck
            aria-hidden
            className="mt-0.5 size-4 shrink-0 text-success-foreground"
          />
          <span>
            <span className="font-medium">{t("guide.expectedResult")}</span>{" "}
            <span className="text-foreground/70">
              <Trans
                t={t}
                i18nKey={`${stepPath}.expect`}
                components={codeComponents}
              />
            </span>
          </span>
        </p>
      )}
      {step.hasNote && (
        <p className="mt-2 max-w-2xl text-sm/relaxed text-foreground/70">
          <Trans t={t} i18nKey={`${stepPath}.note`} components={codeComponents} />
        </p>
      )}
      {step.hasTroubleshooting && (
        <div className="mt-1.5">
          <Button
            type="button"
            variant="ghost"
            className="-ml-2.5 text-foreground/70"
            aria-expanded={isTroubleshootingOpen}
            aria-controls={isTroubleshootingOpen ? troubleshootingId : undefined}
            onClick={() => setIsTroubleshootingOpen(!isTroubleshootingOpen)}
          >
            {t("guide.troubleshooting")}
            <IconChevronDown
              className={cn(
                "transition-transform motion-reduce:transition-none",
                isTroubleshootingOpen && "rotate-180",
              )}
            />
          </Button>
          {isTroubleshootingOpen && (
            <p
              id={troubleshootingId}
              className="mt-1 max-w-2xl rounded-lg bg-foreground/6 px-3 py-2 text-sm/relaxed"
            >
              <Trans
                t={t}
                i18nKey={`${stepPath}.troubleshoot`}
                components={codeComponents}
              />
            </p>
          )}
        </div>
      )}
    </>
  );
}
