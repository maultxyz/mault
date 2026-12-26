import { MarketingSectionHeader } from "@/components/marketing-section-header";
import { DISCORD_URL, MODEL_URL, REPO_URL } from "@/lib/constants/links";
import {
  MARKETING_CONTAINER_CLASS,
  MARKETING_PAGE_PATHS,
  MARKETING_WIDE_PANEL_CLASS,
} from "@/lib/constants/marketing-pages";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function LandingOpenSource() {
  const { t } = useTranslation("landing");
  const linkClassName = "font-medium text-foreground underline underline-offset-4";

  return (
    <section
      id="open-source"
      className={cn(MARKETING_WIDE_PANEL_CLASS, "dark marketing-dark-glow scroll-mt-14 text-foreground")}
    >
      <div className={cn(MARKETING_CONTAINER_CLASS, "py-16 md:py-24")}>
        <MarketingSectionHeader
          heading={t("openSource.heading")}
          subtitle={t("openSource.subtitle")}
        />
        <div className="mt-10 grid overflow-hidden rounded-2xl border bg-black text-base/relaxed max-md:divide-y md:mt-16 md:grid-cols-3 md:divide-x">
          <div className="flex flex-col items-start gap-2 p-6 md:p-8">
            <h3 className="font-mono text-sm font-semibold tracking-wide uppercase">{t("openSource.sourceCode.title")}</h3>
            <p className="text-foreground/75">{t("openSource.sourceCode.description")}</p>
            <a href={REPO_URL} target="_blank" rel="noreferrer" className={linkClassName}>
              {t("openSource.sourceCode.cta")}
            </a>
          </div>
          <div className="flex flex-col items-start gap-2 p-6 md:p-8">
            <h3 className="font-mono text-sm font-semibold tracking-wide uppercase">{t("openSource.printableSorter.title")}</h3>
            <p className="text-foreground/75">{t("openSource.printableSorter.description")}</p>
            <p className="flex flex-wrap gap-x-5 gap-y-1">
              <a href={MODEL_URL} target="_blank" rel="noreferrer" className={linkClassName}>
                {t("openSource.printableSorter.getModel")}
              </a>
              <Link to={MARKETING_PAGE_PATHS.build} className={linkClassName}>
                {t("openSource.printableSorter.buildGuide")}
              </Link>
            </p>
          </div>
          <div className="flex flex-col items-start gap-2 p-6 md:p-8">
            <h3 className="font-mono text-sm font-semibold tracking-wide uppercase">{t("openSource.community.title")}</h3>
            <p className="text-foreground/75">{t("openSource.community.description")}</p>
            <a href={DISCORD_URL} target="_blank" rel="noreferrer" className={linkClassName}>
              {t("openSource.community.cta")}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
