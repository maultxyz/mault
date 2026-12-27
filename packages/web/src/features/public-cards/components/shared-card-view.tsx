import { ThemeToggle } from "@/components/theme-toggle";
import { CardRightsNotice } from "@/components/card-rights-notice";
import { PoweredByMault } from "@/features/public-cards/components/powered-by-mault";
import { PublicCardDetailView } from "@/features/public-cards/components/public-card-detail";
import { MAIN_CONTENT_ID } from "@/lib/constants/a11y";
import { PUBLIC_CARDS_SOURCE_PATHS, PUBLIC_PAGE_TINT_CLASS } from "@/lib/constants/public-cards";
import { cn } from "@/lib/utils";
import type { SharedCardViewProps } from "@/lib/interfaces/public-cards";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

export function SharedCardView({ token, scanId }: SharedCardViewProps) {
  const { t } = useTranslation("cards");
  const source = useMemo(
    () => ({ basePath: PUBLIC_CARDS_SOURCE_PATHS.card, linkParams: { token } }),
    [token],
  );

  return (
    <main
      id={MAIN_CONTENT_ID}
      tabIndex={-1}
      className={cn("flex min-h-dvh flex-col outline-none", PUBLIC_PAGE_TINT_CLASS)}
    >
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-3 md:px-3 md:py-2.5">
        <p className="text-xs text-foreground/70">{t("shareCardLink.sharedPage.readOnly")}</p>
        <div className="flex items-center gap-2.5">
          <PoweredByMault />
          <ThemeToggle variant="outline" size="icon" />
        </div>
      </header>
      <div className="flex flex-1 flex-col rounded-t-card border-t bg-background">
        <PublicCardDetailView source={source} scanId={scanId} />
        <footer className="mt-auto px-4 pt-6 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-3">
          <CardRightsNotice />
        </footer>
      </div>
    </main>
  );
}
