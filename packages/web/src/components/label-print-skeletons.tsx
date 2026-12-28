import { Skeleton } from "@/components/ui/skeleton";

export function LabelSetupSkeleton() {
  return (
    <div className="flex flex-col gap-3 rounded-card border bg-card p-4 md:gap-2 md:p-3">
      <div className="flex items-center justify-between gap-2">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-10 w-28 rounded-lg md:h-7" />
      </div>
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_7rem] md:gap-2">
        {Array.from({ length: 2 }).map((_, index) => (
          <div key={index} className="flex flex-col gap-1.5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-11 w-full rounded-lg md:h-7" />
          </div>
        ))}
      </div>
      <Skeleton className="h-3 w-3/4" />
    </div>
  );
}

export function LabelSheetPreviewSkeleton() {
  return (
    <Skeleton className="mx-auto aspect-[8.5/11] w-full max-w-[215.9mm] rounded-none" />
  );
}
