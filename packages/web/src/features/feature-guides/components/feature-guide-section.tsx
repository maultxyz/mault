import { AnchorLinkButton } from "@/components/guide/anchor-link-button";
import { IconBadge } from "@/components/icon-badge";
import { FeatureGuidePlans } from "@/features/feature-guides/components/feature-guide-plans";
import type {
  FeatureGuideCopy,
  FeatureGuideSectionProps,
} from "@/lib/interfaces/feature-guides";
import { useTranslation } from "react-i18next";

export function FeatureGuideSection({ guide, availability }: FeatureGuideSectionProps) {
  const { t } = useTranslation("features");
  const copy = t(`guides.${guide.key}`, { returnObjects: true }) as FeatureGuideCopy;

  return (
    <article
      id={guide.key}
      aria-labelledby={`${guide.key}-title`}
      className="flex scroll-mt-32 flex-col gap-3 border-t py-8 lg:scroll-mt-20"
    >
      <div className="group/anchor flex items-center gap-3">
        <IconBadge>
          <guide.icon aria-hidden />
        </IconBadge>
        <h3
          id={`${guide.key}-title`}
          className="min-w-0 font-heading text-xl font-semibold tracking-tight text-balance"
        >
          {copy.title}
        </h3>
        <AnchorLinkButton id={guide.key} />
      </div>
      {availability && <FeatureGuidePlans guide={guide} availability={availability} />}
      <p className="max-w-xl text-base/relaxed font-medium text-pretty">{copy.summary}</p>
      <p className="max-w-xl text-sm/relaxed text-pretty text-foreground/75">{copy.body}</p>
      <div className="mt-2 flex max-w-2xl flex-col gap-3 rounded-card border bg-card p-4 md:p-6">
        <h4 className="font-heading text-sm font-semibold">{t("howToUse")}</h4>
        <ol className="flex flex-col gap-2.5">
          {copy.steps.map((step, index) => (
            <li key={step} className="flex gap-3 text-sm/relaxed">
              <span className="w-5 shrink-0 font-heading font-semibold text-primary tabular-nums">
                {index + 1}
              </span>
              <span className="min-w-0">{step}</span>
            </li>
          ))}
        </ol>
      </div>
    </article>
  );
}
