import { BrandMark } from "@/components/brand-mark";
import { PublicNav } from "@/components/public-nav";
import { SiteFooter } from "@/components/site-footer";
import { useClientValue } from "@/hooks/use-client-value";
import { usePublicPageRootClass } from "@/hooks/use-public-page-root-class";
import { MAIN_CONTENT_ID } from "@/lib/constants/a11y";
import { MARKETING_PAGES_HIDDEN } from "@/lib/constants/marketing-site";
import { SERVED_FROM_PI_BUNDLE } from "@/lib/constants/pi-bundle";
import type { AuthPageProps } from "@/lib/interfaces/auth-page";

export function AuthPage({ children }: AuthPageProps) {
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
        className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-12 outline-none md:py-16"
      >
        {!showsWebsiteNavigation && <BrandMark />}
        {children}
      </main>
      {showsWebsiteNavigation && <SiteFooter />}
    </div>
  );
}
