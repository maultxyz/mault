import { SkeletonStatus } from "@/components/skeleton-status";
import { Skeleton } from "@/components/ui/skeleton";
import { MAIN_CONTENT_ID } from "@/lib/constants/a11y";
import {
  ORG_PROFILE_PUBLIC_COLUMN_CLASS,
  ORG_PROFILE_PUBLIC_PAGE_CLASS,
  ORG_PROFILE_PUBLIC_SHOWCASE_CLASS,
  ORG_PROFILE_PUBLIC_SHOWCASE_GRID_CLASS,
  ORG_PROFILE_SKELETON_LINK_COUNT,
  ORG_PROFILE_SKELETON_SHOWCASE_COUNT,
  ORG_PROFILE_SKELETON_SOCIAL_COUNT,
} from "@/lib/constants/org-profile";

export function PublicOrgProfileShowcaseSkeleton() {
  return (
    <div className={ORG_PROFILE_PUBLIC_SHOWCASE_GRID_CLASS}>
      {Array.from({ length: ORG_PROFILE_SKELETON_SHOWCASE_COUNT }, (_, index) => (
        <Skeleton key={index} className="aspect-[2.5/3.5] w-full rounded-lg" />
      ))}
    </div>
  );
}

export function PublicOrgProfileSkeleton() {
  return (
    <main id={MAIN_CONTENT_ID} tabIndex={-1} className={ORG_PROFILE_PUBLIC_PAGE_CLASS}>
      <SkeletonStatus className="flex flex-col pt-12">
        <div className={ORG_PROFILE_PUBLIC_COLUMN_CLASS}>
          <div className="flex flex-col items-center gap-4">
            <Skeleton className="size-28 rounded-full" />
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-4 w-full max-w-sm" />
            <div className="flex gap-3">
              {Array.from({ length: ORG_PROFILE_SKELETON_SOCIAL_COUNT }, (_, index) => (
                <Skeleton key={index} className="size-8 rounded-full" />
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-3">
            {Array.from({ length: ORG_PROFILE_SKELETON_LINK_COUNT }, (_, index) => (
              <Skeleton key={index} className="h-16 w-full rounded-card" />
            ))}
          </div>
        </div>
        <div className={ORG_PROFILE_PUBLIC_SHOWCASE_CLASS}>
          <PublicOrgProfileShowcaseSkeleton />
        </div>
      </SkeletonStatus>
    </main>
  );
}
