import { MAIN_CONTENT_ID } from "@/lib/constants/a11y";
import { PublicAnnouncementBanner } from "@/components/public-announcement-banner";
import { PublicNav } from "@/components/public-nav";
import { SiteFooter } from "@/components/site-footer";
import { usePublicPageRootClass } from "@/hooks/use-public-page-root-class";
import { useScrollToHash } from "@/hooks/use-scroll-to-hash";
import type { GuidePageProps } from "@/lib/interfaces/guide";

export function GuidePage({
  sidebar,
  sidebarLabel,
  children,
}: GuidePageProps) {
  usePublicPageRootClass();
  useScrollToHash();

  return (
    <div className="marketing-type relative isolate flex min-h-screen flex-col bg-background text-foreground">
      <PublicAnnouncementBanner />
      <PublicNav />
      <div className="mx-auto w-full max-w-7xl flex-1 lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
        <aside className="border-r max-lg:hidden">
          <nav
            aria-label={sidebarLabel}
            className="sticky top-14 max-h-[calc(100dvh-3.5rem)] overflow-y-auto py-8 pr-4 pl-5.5"
          >
            {sidebar}
          </nav>
        </aside>
        <main id={MAIN_CONTENT_ID} tabIndex={-1} className="min-w-0 outline-none">
          {children}
        </main>
      </div>
      <SiteFooter />
    </div>
  );
}
