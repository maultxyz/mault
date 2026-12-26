import { MarketingStepList } from "@/components/marketing-step-list";
import { MarketingSection } from "@/components/marketing-section";
import { DISCORD_BOT_INSTALL_URL } from "@/lib/constants/links";
import type { MarketingFeatureItem } from "@/lib/interfaces/marketing-page";
import { useTranslation } from "react-i18next";

export function DiscordBotSetup() {
  const { t } = useTranslation("discordBot");

  return (
    <MarketingSection
      id="setup"
      heading={t("setup.title")}
      subtitle={t("setup.description")}
    >
      <MarketingStepList
        items={t("setup.steps", { returnObjects: true }) as MarketingFeatureItem[]}
        firstStepAction={
          <a
            href={DISCORD_BOT_INSTALL_URL}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-primary underline underline-offset-4"
          >
            {t("setup.installLink")}
          </a>
        }
      />
      <p className="mt-6 text-sm/relaxed text-foreground/70">{t("hero.selfHostedNote")}</p>
    </MarketingSection>
  );
}
