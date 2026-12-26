import { PublicNav } from "@/components/public-nav";
import { SiteFooter } from "@/components/site-footer";
import { usePublicPageRootClass } from "@/hooks/use-public-page-root-class";
import { MAIN_CONTENT_ID } from "@/lib/constants/a11y";
import type { MarketingPageProps } from "@/lib/interfaces/marketing-page";

export function MarketingPage({ banner, belowNav, children }: MarketingPageProps) {
  usePublicPageRootClass();

  return (
    <div className="marketing-type relative isolate flex min-h-screen flex-col overflow-x-clip bg-background text-foreground">
      {banner}
      <PublicNav />
      {belowNav}
      <main id={MAIN_CONTENT_ID} tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
