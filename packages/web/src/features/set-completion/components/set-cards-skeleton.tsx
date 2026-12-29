import { Skeleton } from "@/components/ui/skeleton";
import { ScannedCardGridSkeleton } from "@/features/cards/components/scanned-card-grid-skeleton";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { CARD_GRID_CLASS } from "@/lib/constants/card-grid";
import { SET_CARDS_TOOLBAR_CLASS } from "@/lib/constants/set-completion";

export function SetCardsSkeleton() {
  const isMobile = useIsMobile();
  const results = (
    <>
      <Skeleton className="h-28 w-full shrink-0 rounded-card md:h-10" />
      <div className="@container">
        <ScannedCardGridSkeleton className={CARD_GRID_CLASS} />
      </div>
    </>
  );
  if (isMobile) {
    return (
      <>
        <Skeleton className="h-11 w-full rounded-lg" />
        {results}
      </>
    );
  }
  return (
    <>
      <div className={SET_CARDS_TOOLBAR_CLASS}>
        <Skeleton className="h-7 flex-1 rounded-lg" />
        <Skeleton className="h-7 w-20 shrink-0 rounded-lg" />
        <Skeleton className="size-7 shrink-0 rounded-lg" />
      </div>
      <div className="flex flex-col gap-2 p-2">{results}</div>
    </>
  );
}
