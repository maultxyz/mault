import { MarketingSectionHeader } from "@/components/marketing-section-header";
import { MARKETING_CARD_CLASS } from "@/lib/constants/landing";
import { CHROME_EXTENSION_STEP_ICONS } from "@/lib/constants/chrome-extension";
import { cn } from "@/lib/utils";
import { IconTag } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function ChromeExtensionHowItWorks() {
  const { t } = useTranslation("chromeExtension");
  const steps = t("howItWorks.steps", { returnObjects: true }) as {
    title: string;
    description: string;
  }[];

  return (
    <section id="how-it-works" className="scroll-mt-14">
      <div className="mx-auto max-w-6xl px-4 py-16 md:py-24">
        <MarketingSectionHeader
          eyebrow={t("howItWorks.eyebrow")}
          heading={t("howItWorks.title")}
          subtitle={t("howItWorks.description")}
        />

        <ol className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, i) => {
            const Icon = CHROME_EXTENSION_STEP_ICONS[i] ?? IconTag;
            return (
              <li key={step.title} className={cn(MARKETING_CARD_CLASS, "gap-4")}>
                <div className="flex items-center justify-between gap-2">
                  <Icon aria-hidden className="size-5 text-primary" />
                  <span className="font-heading text-sm font-medium tracking-widest text-foreground/70 tabular-nums">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <div className="flex flex-col items-start gap-1">
                  <p className="font-heading text-sm font-semibold">
                    {step.title}
                  </p>
                  <p className="text-sm/relaxed text-foreground/70">
                    {step.description}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
