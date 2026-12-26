import { GuideCodeBlock } from "@/components/guide/guide-code-block";
import { GuideSectionHeader } from "@/components/guide/guide-section-header";
import { MARKETING_INLINE_CODE_CLASS } from "@/lib/constants/marketing-pages";
import { SELF_HOST_COMMANDS_ANCHOR } from "@/lib/constants/self-host";
import type { SelfHostCommandReferenceProps } from "@/lib/interfaces/self-host";
import { Trans, useTranslation } from "react-i18next";
import {
  GUIDE_SECTION_CLASS,
  GUIDE_SECTION_DESCRIPTION_CLASS,
} from "@/lib/constants/guide";

export function SelfHostCommandReference({
  groups,
  copyKey,
  step,
}: SelfHostCommandReferenceProps) {
  const { t } = useTranslation("selfhost");

  return (
    <section
      id={SELF_HOST_COMMANDS_ANCHOR}
      className={GUIDE_SECTION_CLASS}
    >
      <GuideSectionHeader
        id={SELF_HOST_COMMANDS_ANCHOR}
        step={step}
        heading={t(`commands.${copyKey}.title`)}
      >
        <p className={GUIDE_SECTION_DESCRIPTION_CLASS}>
          <Trans
            t={t}
            i18nKey={`commands.${copyKey}.description`}
            components={{
              code: <code className={MARKETING_INLINE_CODE_CLASS} />,
            }}
          />
        </p>
      </GuideSectionHeader>

      <div className="mt-6 flex flex-col gap-8">
        {groups.map((group) => (
          <div key={group.key} className="flex flex-col gap-3">
            <h3 className="font-heading text-lg font-semibold tracking-tight">
              {t(`commands.groups.${group.key}.title`)}
            </h3>
            <dl className="divide-y overflow-hidden rounded-lg border bg-card">
              {group.commands.map((command) => (
                <div
                  key={command.command}
                  className="grid gap-1 p-4 md:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] md:items-center md:gap-6"
                >
                  <dt className="min-w-0 [&>div]:mt-0">
                    <GuideCodeBlock code={command.command} />
                  </dt>
                  <dd className="mt-2 text-sm/relaxed text-foreground/70 md:mt-0">
                    <Trans
                      t={t}
                      i18nKey={`commands.groups.${group.key}.commands.${command.key}`}
                      components={{
                        code: <code className={MARKETING_INLINE_CODE_CLASS} />,
                      }}
                    />
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </section>
  );
}
