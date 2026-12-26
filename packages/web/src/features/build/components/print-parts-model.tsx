import { GUIDE_SECTION_DESCRIPTION_CLASS } from "@/lib/constants/guide";
import { Skeleton } from "@/components/ui/skeleton";
import { usePrintPartEntries } from "@/features/build/api/use-print-part-entries";
import { lazy, Suspense } from "react";
import { useTranslation } from "react-i18next";

const PrintPartsViewer = lazy(
  () => import("@/features/build/components/print-parts-viewer"),
);

export function PrintPartsModel() {
  const { t } = useTranslation("build");
  const { moduleCount, breakoutHeight, isBreakoutBoard, usesAutoFeeder, entries } =
    usePrintPartEntries();

  return (
    <div className="flex flex-col gap-3 pb-3">
      <p className={GUIDE_SECTION_DESCRIPTION_CLASS}>
        {t("printModel.description", { count: moduleCount })}
      </p>
      <Suspense
        fallback={
          <div role="status" aria-busy="true" className="flex flex-col gap-3">
            <span className="sr-only">{t("a11y.loading", { ns: "common" })}</span>
            <Skeleton className="h-80 rounded-lg sm:h-[28rem]" />
            <Skeleton className="my-0.75 h-3.5 w-2/3" />
            <div className="grid gap-x-4 gap-y-0.5 sm:grid-cols-2">
              {entries.map(({ part }) => (
                <div key={part} className="flex h-8 items-center gap-2.5 px-2">
                  <Skeleton className="h-3.5 w-5 shrink-0" />
                  <Skeleton className="size-4 shrink-0 rounded-sm" />
                  <Skeleton className="h-3.5 w-1/2" />
                </div>
              ))}
            </div>
          </div>
        }
      >
        <PrintPartsViewer
          moduleCount={moduleCount}
          breakoutHeight={breakoutHeight}
          isBreakoutBoard={isBreakoutBoard}
          hasFeederColumn={!usesAutoFeeder}
          entries={entries}
        />
      </Suspense>
    </div>
  );
}
