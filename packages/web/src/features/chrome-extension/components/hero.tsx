import { MARKETING_HERO_TITLE_CLASS } from "@/lib/constants/marketing-pages";
import { buttonVariants } from "@/components/ui/button";
import { neon } from "@/lib/auth/client";
import { SIGN_UP_PATH } from "@/lib/constants/auth";
import { HOME_PATH } from "@/lib/constants/nav";
import { cn } from "@/lib/utils";
import { IconBrandChrome } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function ChromeExtensionHero() {
  const { t } = useTranslation("chromeExtension");
  const { data, isPending } = neon.auth.useSession();
  const isSignedIn = !isPending && !!data?.user;

  return (
    <section className="mx-auto flex max-w-6xl flex-col items-center px-4 pt-16 pb-16 text-center md:pt-24 md:pb-24">
      <p className="inline-flex items-center gap-2 rounded-full bg-foreground/6 px-3 py-1 font-heading text-sm font-medium text-foreground">
        <IconBrandChrome aria-hidden className="size-4 text-primary" />
        {t("hero.comingSoon")}
      </p>
      <p className="mt-6 font-heading text-sm font-medium tracking-widest text-primary uppercase">
        {t("hero.eyebrow")}
      </p>
      <h1 className={cn(MARKETING_HERO_TITLE_CLASS, "mt-6 max-w-4xl")}>
        {t("hero.title")}
      </h1>
      <p className="mt-6 max-w-2xl text-base/relaxed text-balance text-foreground/70 md:text-lg/relaxed">
        {t("hero.description")}
      </p>

      <div className="mt-8 flex flex-wrap justify-center gap-1.5">
        <Link
          to={isSignedIn ? HOME_PATH : SIGN_UP_PATH}
          className={cn(buttonVariants({ variant: "default", size: "lg" }))}
        >
          {isSignedIn ? t("hero.openApp") : t("hero.getStarted")}
        </Link>
        <a
          href="#features"
          className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
        >
          {t("hero.seeFeatures")}
        </a>
      </div>

      <p className="mt-6 max-w-xl text-sm/relaxed text-balance text-foreground/70">
        {t("hero.planNote")}
      </p>
    </section>
  );
}
