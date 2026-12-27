import { Skeleton } from "@/components/ui/skeleton";
import {
  PUBLIC_CARDS_LOADING_FILTER_GROUP_COUNT,
  PUBLIC_CARDS_LOADING_FILTER_OPTION_COUNT,
} from "@/lib/constants/public-cards";

export function PublicCardFilterSkeletons() {
  return Array.from({ length: PUBLIC_CARDS_LOADING_FILTER_GROUP_COUNT }, (_, groupIndex) => (
    <div key={groupIndex} className="flex flex-col">
      <Skeleton className="mb-1.5 h-3 w-20" />
      {Array.from({ length: PUBLIC_CARDS_LOADING_FILTER_OPTION_COUNT }, (_, optionIndex) => (
        <div key={optionIndex} className="flex min-h-7 items-center gap-2 max-md:min-h-10">
          <Skeleton className="size-4 shrink-0" />
          <Skeleton className="h-3 w-32" />
          <Skeleton className="ml-auto h-3 w-6" />
        </div>
      ))}
    </div>
  ));
}
