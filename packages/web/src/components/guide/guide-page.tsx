import { MAIN_CONTENT_ID } from "@/lib/constants/a11y";
import { PublicBackdrop } from "@/components/public-backdrop";
import { PublicAnnouncementBanner } from "@/components/public-announcement-banner";
import { PublicNav } from "@/components/public-nav";
import { useScrollToHash } from "@/hooks/use-scroll-to-hash";
import type { GuidePageProps } from "@/lib/interfaces/guide";

export function GuidePage({
  footer,
  sidebar,
  sidebarLabel,
  children,
}: GuidePageProps) {
  useScrollToHash();

  return (
    <div className="relative isolate flex min-h-screen flex-col bg-background text-foreground">
      <PublicBackdrop />
      <PublicAnnouncementBanner />
      <PublicNav isFullWidth />
      <div className="flex-1 lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
        <aside className="border-r bg-background/60 max-lg:hidden">
          <nav
            aria-label={sidebarLabel}
            className="sticky top-14 max-h-[calc(100dvh-3.5rem)] overflow-y-auto px-3 py-6"
          >
            {sidebar}
          </nav>
        </aside>
        <main id={MAIN_CONTENT_ID} tabIndex={-1} className="min-w-0 outline-none">
          {children}
        </main>
      </div>
      {footer}
    </div>
  );
}
