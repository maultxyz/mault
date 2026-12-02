import { Skeleton } from "@/components/ui/skeleton";
import { LED_RULE_LIST_SKELETON_ROWS } from "@/lib/constants/led-rules";
import { useTranslation } from "react-i18next";

export function LedRuleListSkeleton() {
  const { t } = useTranslation("common");
  return (
    <div role="status" aria-busy="true" className="flex flex-col divide-y divide-border">
      <span className="sr-only">{t("a11y.loading")}</span>
      {Array.from({ length: LED_RULE_LIST_SKELETON_ROWS }).map((_, index) => (
        <div key={index} className="flex items-center gap-3 px-3 py-2">
          <div className="flex shrink-0 flex-col">
            <Skeleton className="size-10 rounded-t-lg rounded-b-none md:size-7" />
            <Skeleton className="size-10 rounded-t-none rounded-b-lg md:size-7" />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Skeleton className="h-3.5 w-2/5" />
            <Skeleton className="h-3.5 w-1/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="h-4 w-7 shrink-0 rounded-full max-md:h-6 max-md:w-10" />
          <div className="flex shrink-0">
            <Skeleton className="size-10 rounded-l-lg rounded-r-none md:size-7" />
            <Skeleton className="size-10 rounded-l-none rounded-r-lg md:size-7" />
          </div>
        </div>
      ))}
    </div>
  );
}
