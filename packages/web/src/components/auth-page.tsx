import { BrandMark } from "@/components/brand-mark";
import { PublicNav } from "@/components/public-nav";
import { SiteFooter } from "@/components/site-footer";
import { useClientValue } from "@/hooks/use-client-value";
import { usePublicPageRootClass } from "@/hooks/use-public-page-root-class";
import { MAIN_CONTENT_ID } from "@/lib/constants/a11y";
import { AUTH_PAGE_CONTROL_SIZE_CLASS } from "@/lib/constants/auth-page";
import { TWO_SORTERS_IMAGE } from "@/lib/constants/landing";
import {
  MARKETING_CONTAINER_CLASS,
  MARKETING_HERO_TITLE_CLASS,
} from "@/lib/constants/marketing-pages";
import { MARKETING_PAGES_HIDDEN } from "@/lib/constants/marketing-site";
import { SERVED_FROM_PI_BUNDLE } from "@/lib/constants/pi-bundle";
import type { AuthPageProps } from "@/lib/interfaces/auth-page";
import { cn } from "@/lib/utils";

export function AuthPage({
  title,
  description,
  announcesDescription = false,
  notice,
  footer,
  children,
}: AuthPageProps) {
  usePublicPageRootClass();
  const isDesktopApp = useClientValue(() => !!window.maultDesktop, false);
  const showsWebsiteNavigation =
    !SERVED_FROM_PI_BUNDLE && !MARKETING_PAGES_HIDDEN && !isDesktopApp;

  return (
    <div className="marketing-type flex min-h-dvh flex-col bg-background text-foreground">
      {showsWebsiteNavigation && <PublicNav />}
      <main
        id={MAIN_CONTENT_ID}
        tabIndex={-1}
        className={cn(
          MARKETING_CONTAINER_CLASS,
          "grid flex-1 items-center gap-10 py-12 outline-none md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] md:py-10 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:gap-20",
        )}
      >
        <div className="flex w-full flex-col self-start md:self-center">
          {!showsWebsiteNavigation && <BrandMark className="mb-8 self-start" />}
          <h1 className={cn(MARKETING_HERO_TITLE_CLASS, "md:text-4xl")}>{title}</h1>
          {description && (
            <p
              role={announcesDescription ? "status" : undefined}
              className="mt-3 text-base/relaxed text-pretty text-foreground/75"
            >
              {description}
            </p>
          )}
          {notice && <div className="mt-6">{notice}</div>}
          {children && <div className={cn("mt-8", AUTH_PAGE_CONTROL_SIZE_CLASS)}>{children}</div>}
          {footer && <div className="mt-6 text-sm text-foreground/75">{footer}</div>}
        </div>
        <div className="hidden h-[min(44rem,calc(100dvh-9rem))] min-h-120 overflow-hidden rounded-[2rem] md:block">
          <img
            {...TWO_SORTERS_IMAGE}
            sizes="(min-width: 80rem) 48rem, 60vw"
            alt=""
            loading="lazy"
            className="size-full object-cover object-[58%_50%]"
          />
        </div>
      </main>
      {showsWebsiteNavigation && <SiteFooter />}
    </div>
  );
}
