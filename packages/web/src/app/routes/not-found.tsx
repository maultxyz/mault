import { MARKETING_HERO_TITLE_CLASS } from "@/lib/constants/marketing-pages";
import { MAIN_CONTENT_ID } from "@/lib/constants/a11y";
import { SERVED_FROM_PI_BUNDLE } from "@/lib/constants/pi-bundle";
import { buttonVariants } from "@/components/ui/button";
import { PublicBackdrop } from "@/components/public-backdrop";
import { PublicNav } from "@/components/public-nav";
import { LandingFooter } from "@/features/landing/components/footer";
import { usePageMeta } from "@/hooks/use-page-meta";
import { SITE_NAME } from "@/lib/constants/seo";
import { cn } from "@/lib/utils";
import { IconArrowRight } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";

export default function NotFoundPage() {
  const { t } = useTranslation("common");
  const { pathname } = useLocation();
  usePageMeta({
    title: `${t("notFound.title")} | ${SITE_NAME}`,
    description: t("notFound.description"),
    path: pathname,
    noIndex: true,
  });

  return (
    <div className="relative isolate flex min-h-dvh flex-col bg-background text-foreground">
      {!SERVED_FROM_PI_BUNDLE && <PublicBackdrop />}
      {!SERVED_FROM_PI_BUNDLE && <PublicNav />}
      <main
        id={MAIN_CONTENT_ID}
        tabIndex={-1}
        className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center gap-5 px-4 py-16 text-center outline-none md:py-24"
      >
        <p className="font-heading text-sm font-medium tracking-widest text-foreground/70 uppercase tabular-nums">
          404
        </p>
        <h1 className={MARKETING_HERO_TITLE_CLASS}>{t("notFound.title")}</h1>
        <p className="max-w-md text-base/relaxed text-foreground/70">
          {t("notFound.description")}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <Link to="/" className={cn(buttonVariants({ variant: "default", size: "lg" }))}>
            {t("backHome")}
            <IconArrowRight size={16} />
          </Link>
          {!SERVED_FROM_PI_BUNDLE && (
            <Link to="/features" className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>
              {t("publicNav.pages.features")}
            </Link>
          )}
        </div>
      </main>
      {!SERVED_FROM_PI_BUNDLE && <LandingFooter />}
    </div>
  );
}
