import { Skeleton } from "@/components/ui/skeleton";
import { PublicCardFilterSkeletons } from "@/features/public-cards/components/public-card-filter-skeletons";
import { PublicCardTileSkeletons } from "@/features/public-cards/components/public-card-tile-skeletons";
import { MAIN_CONTENT_ID } from "@/lib/constants/a11y";
import {
  PUBLIC_PAGE_FOOTER_CLASS,
  PUBLIC_PAGE_HEADER_CLASS,
  PUBLIC_PAGE_PANEL_CLASS,
  PUBLIC_PAGE_SHELL_CLASS,
  PUBLIC_PAGE_SIDEBAR_CLASS,
} from "@/lib/constants/public-cards";
import { useTranslation } from "react-i18next";

export function PublicCardsLoadingScreen() {
  const { t } = useTranslation("common");

  return (
    <main id={MAIN_CONTENT_ID} tabIndex={-1} className={PUBLIC_PAGE_SHELL_CLASS}>
      <span role="status" className="sr-only">
        {t("a11y.loading")}
      </span>
      <header className={PUBLIC_PAGE_HEADER_CLASS}>
        <div className="flex min-w-0 items-center gap-2.5">
          <Skeleton className="h-5 w-8 shrink-0" />
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-16" />
          </div>
        </div>
        <Skeleton className="h-10 w-full rounded-lg md:h-7" />
        <Skeleton className="hidden h-7 w-28 justify-self-end rounded-lg md:block" />
      </header>
      <div className={PUBLIC_PAGE_PANEL_CLASS}>
        <div className="flex min-h-0 flex-1">
          <aside aria-hidden className={PUBLIC_PAGE_SIDEBAR_CLASS}>
            <PublicCardFilterSkeletons />
          </aside>
          <div className="@container min-w-0 flex-1 overflow-hidden px-4 py-2 md:px-3">
            <div className="mb-2 flex items-center justify-between gap-1.5">
              <Skeleton className="h-10 w-28 rounded-lg md:h-4" />
              <Skeleton className="h-10 w-40 rounded-lg md:h-7" />
            </div>
            <PublicCardTileSkeletons />
          </div>
        </div>
      </div>
      <footer aria-hidden className={PUBLIC_PAGE_FOOTER_CLASS}>
        <Skeleton className="h-4 w-36" />
      </footer>
    </main>
  );
}
