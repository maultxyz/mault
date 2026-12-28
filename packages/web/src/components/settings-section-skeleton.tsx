import { SkeletonStatus } from "@/components/skeleton-status";
import { Skeleton } from "@/components/ui/skeleton";
import type {
  SettingsSectionSkeletonProps,
  SettingsSectionsSkeletonProps,
} from "@/lib/interfaces/skeletons";
import {
  SETTINGS_FLAT_ITEM_CLASS_NAME,
  SETTINGS_FLAT_STACK_CLASS_NAME,
  SETTINGS_GROUPED_ITEM_CLASS_NAME,
} from "@/lib/constants/settings";
import { SettingsSectionLayoutContext } from "@/lib/settings-section-context";
import { cn } from "@/lib/utils";
import { useContext } from "react";

export function SettingsSectionSkeleton({
  fields = 2,
  hasDescription = true,
  hasAction = false,
  hasFieldDescriptions = false,
  controlClassName,
  fieldGridClassName,
  children,
}: SettingsSectionSkeletonProps) {
  const layout = useContext(SettingsSectionLayoutContext);
  return (
    <div
      className={cn(
        "flex flex-col gap-4 md:gap-2",
        layout === "grouped" && SETTINGS_GROUPED_ITEM_CLASS_NAME,
        layout === "flat" && cn("md:gap-3", SETTINGS_FLAT_ITEM_CLASS_NAME),
        layout === "card" && "rounded-card border bg-card p-5 md:p-2.5",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="flex h-5 items-center">
            <Skeleton className="h-3.5 w-40" />
          </div>
          {hasDescription && (
            <div className="flex h-5 items-center">
              <Skeleton className="h-3 w-3/4 max-w-md" />
            </div>
          )}
        </div>
        {hasAction && <Skeleton className="h-10 w-28 shrink-0 rounded-lg md:h-7" />}
      </div>
      {children ?? (
        <div className={cn("grid gap-4 md:gap-2", fieldGridClassName)}>
          {Array.from({ length: fields }).map((_, index) => (
            <div key={index} className="flex flex-col gap-1.5">
              <Skeleton className="h-3 w-28" />
              <Skeleton className={cn("h-11 w-full rounded-lg md:h-7", controlClassName)} />
              {hasFieldDescriptions && <Skeleton className="h-3 w-2/3" />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function SettingsSectionsSkeleton({ sections, className }: SettingsSectionsSkeletonProps) {
  const layout = useContext(SettingsSectionLayoutContext);
  return (
    <SkeletonStatus
      className={cn(
        "flex flex-col gap-4 md:gap-2",
        layout === "grouped" && cn("md:gap-2.5", SETTINGS_GROUPED_ITEM_CLASS_NAME),
        layout === "flat" && cn(SETTINGS_FLAT_STACK_CLASS_NAME, SETTINGS_FLAT_ITEM_CLASS_NAME),
        className,
      )}
    >
      {sections.map((section, index) => (
        <SettingsSectionSkeleton key={index} {...section} />
      ))}
    </SkeletonStatus>
  );
}
