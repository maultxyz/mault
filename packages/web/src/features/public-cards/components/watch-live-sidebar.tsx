import { SessionErrorsPanel } from "@/features/scanner/components/session-errors-panel";
import { UnmatchedCardsPanel } from "@/features/scanner/components/unmatched-cards-panel";
import type { WatchLiveSidebarProps } from "@/lib/interfaces/public-cards";

export function WatchLiveSidebar({ session }: WatchLiveSidebarProps) {
  return (
    <div className="flex shrink-0 flex-col gap-2 empty:hidden">
      <UnmatchedCardsPanel cards={session.unmatchedCards} total={session.unmatchedCount} />
      <SessionErrorsPanel errors={session.errors} />
    </div>
  );
}
