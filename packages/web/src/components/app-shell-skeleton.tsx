import { SeasonalGarlandStrip } from "@/components/seasonal-decor";
import { Skeleton } from "@/components/ui/skeleton";
import {
  APP_SHELL_SKELETON_CARD_COUNT,
  APP_SHELL_SKELETON_MOBILE_CARD_COUNT,
  APP_SHELL_SKELETON_MOBILE_TAB_COUNT,
  APP_SHELL_SKELETON_NAV_ITEM_COUNT,
} from "@/lib/constants/loading";
import { SIDEBAR_WIDTH_CLASS } from "@/lib/constants/nav";
import { useSidebarExpanded } from "@/lib/sidebar-item";
import { cn } from "@/lib/utils";

function CardTileSkeletons({ count }: { count: number }) {
  return Array.from({ length: count }, (_, index) => (
    <div key={index} className="flex min-w-0 flex-col gap-1.5">
      <Skeleton className="aspect-[2.5/3.5] w-full rounded-lg" />
      <Skeleton className="h-3 w-3/4 rounded-sm" />
      <Skeleton className="h-3 w-1/2 rounded-sm" />
    </div>
  ));
}

export function AppShellSkeleton({ className }: { className?: string }) {
  const [isSidebarExpanded] = useSidebarExpanded();

  return (
    <div aria-hidden className={cn("flex h-dvh w-dvw flex-col bg-sidebar", className)}>
      <div className="flex min-h-0 flex-1 flex-col max-md:hidden">
        <div className="flex h-9 shrink-0 items-center gap-2 pr-3">
          <div
            className={cn(
              "flex shrink-0 items-center gap-1.5 pl-2.5",
              isSidebarExpanded ? SIDEBAR_WIDTH_CLASS.expanded : SIDEBAR_WIDTH_CLASS.collapsed,
            )}
          >
            <Skeleton className="h-3 w-5 shrink-0 rounded-sm" />
            {isSidebarExpanded && <Skeleton className="h-4 w-10 rounded-sm" />}
          </div>
          <Skeleton className="h-4 w-28 rounded-sm" />
          <Skeleton className="h-4 w-36 rounded-sm" />
          <Skeleton className="ml-auto size-6 rounded-full" />
        </div>
        <div className="flex min-h-0 flex-1 pb-6">
          <div
            className={cn(
              "flex flex-none flex-col gap-2 pt-1",
              isSidebarExpanded
                ? cn(SIDEBAR_WIDTH_CLASS.expanded, "px-2")
                : cn(SIDEBAR_WIDTH_CLASS.collapsed, "items-center"),
            )}
          >
            {Array.from({ length: APP_SHELL_SKELETON_NAV_ITEM_COUNT }, (_, index) => (
              <Skeleton
                key={index}
                className={cn("h-7 rounded-lg", isSidebarExpanded ? "w-full" : "w-7")}
              />
            ))}
          </div>
          <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-tl-card border-t border-l bg-background">
            <SeasonalGarlandStrip />
            <div className="flex min-h-0 flex-1 flex-col gap-4 p-4">
              <div className="flex flex-col gap-2">
                <Skeleton className="h-6 w-48 rounded-sm" />
                <Skeleton className="h-4 w-72 rounded-sm" />
              </div>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-3">
                <CardTileSkeletons count={APP_SHELL_SKELETON_CARD_COUNT} />
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col md:hidden">
        <div className="flex flex-1 flex-col gap-4 overflow-hidden px-4 pt-[calc(env(safe-area-inset-top)+1rem)]">
          <Skeleton className="h-8 w-40 rounded-sm" />
          <Skeleton className="h-10 w-full rounded-lg" />
          <div className="grid grid-cols-3 gap-x-3 gap-y-5">
            <CardTileSkeletons count={APP_SHELL_SKELETON_MOBILE_CARD_COUNT} />
          </div>
        </div>
        <div className="grid h-14 shrink-0 grid-cols-4 place-items-center pb-[env(safe-area-inset-bottom)]">
          {Array.from({ length: APP_SHELL_SKELETON_MOBILE_TAB_COUNT }, (_, index) => (
            <Skeleton key={index} className="size-6 rounded-md" />
          ))}
        </div>
      </div>
    </div>
  );
}
