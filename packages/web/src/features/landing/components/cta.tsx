import { buttonVariants } from "@/components/ui/button";
import { MARKETING_BAND_TONE_CLASSES } from "@/lib/constants/marketing-pages";
import { cn } from "@/lib/utils";
import { IconArrowRight } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function LandingCta() {
  const { t } = useTranslation("landing");
  const toneClasses = MARKETING_BAND_TONE_CLASSES.purple;

  return (
    <section className={toneClasses.band}>
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-5 px-4 py-16 text-center md:py-24">
        <p className={cn("font-heading text-sm font-medium tracking-widest uppercase", toneClasses.eyebrow)}>
          {t("cta.eyebrow")}
        </p>
        <h2 className={cn("text-4xl leading-[1.05] font-heading font-semibold tracking-tight text-balance md:text-6xl", toneClasses.heading)}>
          {t("cta.heading")}
        </h2>
        <p className={cn("max-w-md text-base/relaxed md:text-lg/relaxed", toneClasses.body)}>
          {t("cta.subtitle")}
        </p>
        <Link
          to="/auth/sign-up"
          className={cn(buttonVariants({ variant: "outline", size: "lg" }), "mt-2")}
        >
          {t("getStartedFree")}
          <IconArrowRight size={16} />
        </Link>
      </div>
    </section>
  );
}
