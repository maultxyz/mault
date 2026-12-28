import { MarketingHero } from "@/components/marketing-hero";
import { AddBotButton } from "@/features/discord-bot/components/add-bot-button";
import { buttonVariants } from "@/components/ui/button";
import { neon } from "@/lib/auth/client";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function DiscordBotHero() {
  const { t } = useTranslation("discordBot");
  const { data, isPending } = neon.auth.useSession();
  const isSignedIn = !isPending && !!data?.user;

  return (
    <MarketingHero
      title={t("hero.title")}
      description={t("hero.description")}
    >
      <div className="flex flex-wrap gap-1.5">
        <AddBotButton />
        <Link
          to={isSignedIn ? SETTINGS_PATHS.notifications : "/auth/sign-up"}
          className={cn(buttonVariants({ variant: "secondary", size: "marketing-lg" }))}
        >
          {isSignedIn ? t("hero.openSettings") : t("hero.getStarted")}
        </Link>
        <a
          href="#setup"
          className={cn(buttonVariants({ variant: "ghost", size: "marketing-lg" }))}
        >
          {t("hero.seeSetup")}
        </a>
      </div>
    </MarketingHero>
  );
}
