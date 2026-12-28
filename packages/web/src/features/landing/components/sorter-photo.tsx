import { TWO_SORTERS_IMAGE } from "@/lib/constants/landing";
import { LandingPlatformStats } from "@/features/landing/components/stats";
import {
  MARKETING_CONTAINER_CLASS,
  MARKETING_WIDE_PANEL_CLASS,
} from "@/lib/constants/marketing-pages";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export function LandingSorterPhoto() {
  const { t } = useTranslation("landing");

  return (
    <section className="pt-8 md:pt-12">
      <div className={MARKETING_WIDE_PANEL_CLASS}>
        <img
          {...TWO_SORTERS_IMAGE}
          sizes="100vw"
          alt={t("hero.photoAlt")}
          loading="lazy"
          className="aspect-4/3 max-h-[34rem] w-full object-cover object-[50%_45%] md:aspect-video"
        />
      </div>
      <div className={cn(MARKETING_CONTAINER_CLASS, "pt-10 md:pt-12")}>
        <LandingPlatformStats />
      </div>
    </section>
  );
}
