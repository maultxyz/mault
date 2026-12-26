import { buttonVariants } from "@/components/ui/button";
import { DISCORD_BOT_INSTALL_URL } from "@/lib/constants/links";
import { cn } from "@/lib/utils";
import { IconBrandDiscord } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function AddBotButton() {
  const { t } = useTranslation("discordBot");

  return (
    <a
      href={DISCORD_BOT_INSTALL_URL}
      target="_blank"
      rel="noreferrer"
      className={cn(buttonVariants({ variant: "default", size: "marketing-lg" }))}
    >
      <IconBrandDiscord aria-hidden />
      {t("hero.addToDiscord")}
    </a>
  );
}
