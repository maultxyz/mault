import { MarketingClosingPanel } from "@/components/marketing-closing-panel";
import { AddBotButton } from "@/features/discord-bot/components/add-bot-button";
import { DiscordBotCommands } from "@/features/discord-bot/components/commands";
import { DiscordBotFeatures } from "@/features/discord-bot/components/features";
import { DiscordBotHero } from "@/features/discord-bot/components/hero";
import { DiscordBotSetup } from "@/features/discord-bot/components/setup";
import { MarketingPage } from "@/components/marketing-page";
import { usePageMeta } from "@/hooks/use-page-meta";
import { useTranslation } from "react-i18next";

export default function DiscordBotPage() {
  const { t } = useTranslation("discordBot");
  usePageMeta({
    title: t("meta.title"),
    description: t("meta.description"),
    path: "/discord-bot",
  });

  return (
    <MarketingPage>
      <DiscordBotHero />
      <DiscordBotFeatures />
      <DiscordBotSetup />
      <DiscordBotCommands />
      <MarketingClosingPanel heading={t("closing.heading")} subtitle={t("closing.subtitle")}>
        <AddBotButton />
      </MarketingClosingPanel>
    </MarketingPage>
  );
}
