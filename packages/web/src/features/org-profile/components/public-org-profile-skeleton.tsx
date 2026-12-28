import { SkeletonStatus } from "@/components/skeleton-status";
import { Skeleton } from "@/components/ui/skeleton";
import { MAIN_CONTENT_ID } from "@/lib/constants/a11y";
import {
  ORG_PROFILE_PUBLIC_INTRO_CLASS,
  ORG_PROFILE_PUBLIC_INTRO_WITH_ACTIONS_CLASS,
  ORG_PROFILE_PUBLIC_LAYOUT_CLASS,
  ORG_PROFILE_PUBLIC_PAGE_CLASS,
  ORG_PROFILE_SKELETON_LINK_COUNT,
  ORG_PROFILE_SKELETON_SHOWCASE_COUNT,
  ORG_PROFILE_SKELETON_SOCIAL_COUNT,
} from "@/lib/constants/org-profile";
import { showcaseGridClass } from "@/features/org-profile/lib/showcase-columns";
import type { PublicOrgProfileShowcaseSkeletonProps } from "@/lib/interfaces/org-profile";
import { cn } from "@/lib/utils";

export function PublicOrgProfileShowcaseSkeleton({
  cardCount = ORG_PROFILE_SKELETON_SHOWCASE_COUNT,
}: PublicOrgProfileShowcaseSkeletonProps) {
  return (
    <div className={showcaseGridClass(cardCount)}>
      {Array.from({ length: cardCount }, (_, index) => (
        <Skeleton key={index} className="aspect-[2.5/3.5] w-full rounded-lg" />
      ))}
    </div>
  );
}

export function PublicOrgProfileSkeleton() {
  return (
    <main id={MAIN_CONTENT_ID} tabIndex={-1} className={ORG_PROFILE_PUBLIC_PAGE_CLASS}>
      <SkeletonStatus className="pt-13">
        <div className={ORG_PROFILE_PUBLIC_LAYOUT_CLASS}>
          <div className={cn(ORG_PROFILE_PUBLIC_INTRO_CLASS, ORG_PROFILE_PUBLIC_INTRO_WITH_ACTIONS_CLASS)}>
            <div className="flex flex-col items-center gap-5 md:items-start">
              <Skeleton className="size-24 rounded-full" />
              <Skeleton className="h-10 w-64" />
              <Skeleton className="h-4 w-full max-w-sm" />
              <div className="flex gap-2">
                {Array.from({ length: ORG_PROFILE_SKELETON_SOCIAL_COUNT }, (_, index) => (
                  <Skeleton key={index} className="size-11 rounded-full" />
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-2">
              {Array.from({ length: ORG_PROFILE_SKELETON_LINK_COUNT }, (_, index) => (
                <Skeleton key={index} className="h-16 w-full rounded-card" />
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-4">
            <Skeleton className="h-8 w-40" />
            <PublicOrgProfileShowcaseSkeleton />
          </div>
        </div>
      </SkeletonStatus>
    </main>
  );
}
