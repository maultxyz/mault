import {
  MARKETING_CONTAINER_CLASS,
  MARKETING_HERO_TITLE_CLASS,
  MARKETING_PANEL_TITLE_CLASS,
} from "@/lib/constants/marketing-pages";
import { cn } from "@/lib/utils";
import { MarketingPage } from "@/components/marketing-page";
import { LEGAL_EFFECTIVE_DATE as EFFECTIVE_DATE } from "@/lib/constants/legal";
import { CONTACT_EMAIL } from "@/lib/constants/links";
import { usePageMeta } from "@/hooks/use-page-meta";
import { useTranslation } from "react-i18next";
import type { LegalSection } from "@/lib/interfaces/legal";

function withContactEmail(text: string) {
  return text.replace("{{email}}", CONTACT_EMAIL);
}

export function LegalPage({ page }: { page: "privacy" | "terms" }) {
  const { t, i18n } = useTranslation("legal");
  usePageMeta({
    title: t(`meta.${page}.title`),
    description: t(`meta.${page}.description`),
    path: `/${page}`,
  });
  const intro = t(`${page}.intro`, { returnObjects: true }) as string[];
  const sections = t(`${page}.sections`, {
    returnObjects: true,
  }) as LegalSection[];
  const updatedDate = new Intl.DateTimeFormat(i18n.language, {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(EFFECTIVE_DATE));

  return (
    <MarketingPage>
      <div className={cn(MARKETING_CONTAINER_CLASS, "pt-14 pb-16 md:pt-24 md:pb-24")}>
        <div className="max-w-3xl">
          <h1 className={MARKETING_HERO_TITLE_CLASS}>
            {t(`${page}.title`)}
          </h1>
          <p className="mt-4 text-base text-foreground/70">
            {t("effectiveDateLabel", { date: updatedDate })}
          </p>
          <div className="mt-8 flex max-w-xl flex-col gap-4 text-base/relaxed text-pretty text-foreground/75">
            {intro.map((paragraph, i) => (
              <p key={i}>{withContactEmail(paragraph)}</p>
            ))}
          </div>
          {sections.map((section) => (
            <section key={section.heading} className="mt-12">
              <h2 className={MARKETING_PANEL_TITLE_CLASS}>
                {section.heading}
              </h2>
              <div className="mt-4 flex max-w-xl flex-col gap-4 text-base/relaxed text-pretty text-foreground/75">
                {section.body.map((paragraph, i) => (
                  <p key={i}>{withContactEmail(paragraph)}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </MarketingPage>
  );
}
