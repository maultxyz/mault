import { MARKETING_BAND_TONE_CLASSES } from "@/lib/constants/marketing-pages";
import { MarketingSectionHeader } from "@/components/marketing-section-header";
import { MARKETING_CARD_CLASS } from "@/lib/constants/landing";
import { CHROME_EXTENSION_FEATURE_ICONS } from "@/lib/constants/chrome-extension";
import { cn } from "@/lib/utils";
import { IconChecklist } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function ChromeExtensionFeatures() {
  const { t } = useTranslation("chromeExtension");
  const features = t("features.items", { returnObjects: true }) as {
    title: string;
    description: string;
  }[];

  return (
    <section id="features" className={cn("scroll-mt-14", MARKETING_BAND_TONE_CLASSES.purple.band)}>
      <div className="mx-auto max-w-6xl px-4 py-16 md:py-24">
        <MarketingSectionHeader
          tone="purple"
          eyebrow={t("features.eyebrow")}
          heading={t("features.title")}
          subtitle={t("features.description")}
        />

        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, i) => {
            const Icon = CHROME_EXTENSION_FEATURE_ICONS[i] ?? IconChecklist;
            return (
              <li key={feature.title} className={cn(MARKETING_CARD_CLASS, "gap-3")}>
                <Icon aria-hidden className="size-5 text-primary" />
                <div>
                  <p className="font-heading text-sm font-semibold">
                    {feature.title}
                  </p>
                  <p className="text-sm/relaxed text-foreground/70">
                    {feature.description}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
