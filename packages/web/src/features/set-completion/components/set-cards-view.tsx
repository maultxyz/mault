import { LoadErrorCallout } from "@/components/load-error-callout";
import { useSetCardsPage } from "@/features/set-completion/api/use-set-cards-page";
import { SetCardsBrowser } from "@/features/set-completion/components/set-cards-browser";
import { SetCardsSkeleton } from "@/features/set-completion/components/set-cards-skeleton";
import type { SetCardsViewProps } from "@/lib/interfaces/set-completion";
import { useTranslation } from "react-i18next";

export function SetCardsView({ scope, setCode, game, showsCollectionPlaces }: SetCardsViewProps) {
  const { t } = useTranslation("collections");
  const { data: set, isError, isPlaceholderData, prefetchPage, refetch } = useSetCardsPage(scope, setCode);

  if (set) {
    return (
      <SetCardsBrowser
        set={set}
        game={game}
        showsCollectionPlaces={showsCollectionPlaces}
        isLoadingPage={isPlaceholderData}
        onPageIntent={prefetchPage}
      />
    );
  }
  if (!isError) return <SetCardsSkeleton />;
  return (
    <div className="md:p-2">
      <LoadErrorCallout message={t("setCompletion.loadFailed")} onRetry={() => void refetch()} />
    </div>
  );
}
