import type { FeatureSpotlightStageProps } from "@/lib/interfaces/landing";
import { useTranslation } from "react-i18next";

export function FeatureSpotlightStage({ children }: FeatureSpotlightStageProps) {
  const { t } = useTranslation("landing");

  return (
    <figure className="min-w-0">
      {children}
      <figcaption className="mt-3 text-sm text-foreground/70">
        {t("features.demo.caption")}
      </figcaption>
    </figure>
  );
}
