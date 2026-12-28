import { MarketingSection } from "@/components/marketing-section";
import { DISCORD_BOT_COMMANDS } from "@/lib/constants/discord-bot";
import { useTranslation } from "react-i18next";

export function DiscordBotCommands() {
  const { t } = useTranslation("discordBot");

  return (
    <MarketingSection
      id="commands"
      heading={t("commands.title")}
      subtitle={t("commands.description")}
    >
      <ul className="grid gap-px overflow-hidden rounded-2xl border bg-border lg:grid-cols-2">
        {DISCORD_BOT_COMMANDS.map((key) => (
          <li key={key} className="flex flex-col gap-2 bg-background p-6 md:px-8">
            <code className="font-mono text-base font-medium text-primary">
              {t(`commands.items.${key}.usage`)}
            </code>
            <p className="max-w-xl text-base/relaxed text-pretty text-foreground/75">
              {t(`commands.items.${key}.description`)}
            </p>
          </li>
        ))}
      </ul>
    </MarketingSection>
  );
}
