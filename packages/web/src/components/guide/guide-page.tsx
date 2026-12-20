import { MAIN_CONTENT_ID } from "@/lib/constants/a11y";
import { PublicBackdrop } from "@/components/public-backdrop";
import { PublicAnnouncementBanner } from "@/components/public-announcement-banner";
import { PublicNav } from "@/components/public-nav";
import { useScreenWakeLock } from "@/hooks/use-screen-wake-lock";
import { useScrollToHash } from "@/hooks/use-scroll-to-hash";
import { guideKeepScreenOnStore } from "@/lib/guide-keep-screen-on-store";
import type { GuidePageProps } from "@/lib/interfaces/guide";
import { useSyncExternalStore } from "react";

export function GuidePage({
  footer,
  sidebar,
  sidebarLabel,
  children,
}: GuidePageProps) {
  useScrollToHash();
  const isKeepingScreenOn = useSyncExternalStore(
    guideKeepScreenOnStore.subscribe,
    guideKeepScreenOnStore.getSnapshot,
    () => false,
  );
  useScreenWakeLock(isKeepingScreenOn);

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
