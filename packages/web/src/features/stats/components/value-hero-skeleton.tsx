import { Skeleton } from "@/components/ui/skeleton";

export function ValueHeroSkeleton() {
  return (
    <div className="flex flex-col rounded-card bg-linear-to-br from-hero-from to-hero-to">
      <div className="flex flex-1 flex-col gap-0.5 p-4 md:p-3">
        <div className="flex h-5 items-center">
          <Skeleton className="h-3.5 w-28 bg-white/20" />
        </div>
        <div className="flex h-9 items-center md:h-8">
          <Skeleton className="h-7 w-44 md:h-6 md:w-36 bg-white/20" />
        </div>
        <div className="flex h-4 items-center">
          <Skeleton className="h-3 w-40 bg-white/20" />
        </div>
      </div>
      <div className="grid grid-cols-3 divide-x divide-white/20 border-t border-white/20">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="flex flex-col gap-1 px-4 py-2 md:px-3 md:py-1.5">
            <Skeleton className="h-5 w-12 bg-white/20" />
            <Skeleton className="h-3 w-16 bg-white/20" />
          </div>
        ))}
      </div>
    </div>
  );
}
