import { FeatureSpotlightStage } from "@/features/landing/components/feature-spotlight-stage";
import { MARKETING_PANEL_TITLE_CLASS } from "@/lib/constants/marketing-pages";
import type { FeatureSpotlightPanelProps } from "@/lib/interfaces/landing";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export function FeatureSpotlightPanel({ spotlight }: FeatureSpotlightPanelProps) {
  const { t } = useTranslation("landing");
  const { key, demo: Demo, layout, isNew } = spotlight;

  return (
    <article
      className={cn(
        "flex min-w-0 flex-col gap-6 bg-background p-4 md:p-8",
        layout === "wide" && "lg:col-span-2",
      )}
    >
      <div className="flex max-w-xl flex-col gap-2">
        <h3 className={MARKETING_PANEL_TITLE_CLASS}>{t(`features.items.${key}.title`)}</h3>
        <p className="text-base/relaxed text-pretty text-foreground/75">
          {isNew && <strong className="font-semibold text-foreground">{t("features.new")}. </strong>}
          {t(`features.items.${key}.description`)}
        </p>
      </div>
      <FeatureSpotlightStage>
        <Demo />
      </FeatureSpotlightStage>
    </article>
  );
}
