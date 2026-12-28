import { buttonVariants } from "@/components/ui/button";
import { neon } from "@/lib/auth/client";
import { SIGN_UP_PATH } from "@/lib/constants/auth";
import { HOME_PATH } from "@/lib/constants/nav";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function GetStartedButton() {
  const { t } = useTranslation("chromeExtension");
  const { data, isPending } = neon.auth.useSession();
  const isSignedIn = !isPending && !!data?.user;

  return (
    <Link
      to={isSignedIn ? HOME_PATH : SIGN_UP_PATH}
      className={cn(buttonVariants({ variant: "default", size: "marketing-lg" }))}
    >
      {isSignedIn ? t("hero.openApp") : t("hero.getStarted")}
    </Link>
  );
}
