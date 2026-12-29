import { EmptyState } from "@/components/empty-state";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { PageHeader } from "@/components/page-header";
import { useBilling } from "@/features/billing/api/use-billing";
import { useCollections } from "@/features/collections/api/use-collections";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useSetCardsPage } from "@/features/set-completion/api/use-set-cards-page";
import { useSetCompletionParams } from "@/features/set-completion/api/use-set-completion-params";
import { SetCardsView } from "@/features/set-completion/components/set-cards-view";
import { SetCompletionCollectionSelect } from "@/features/set-completion/components/set-completion-collection-select";
import { SetCompletionList } from "@/features/set-completion/components/set-completion-list";
import { SetCompletionListSkeleton } from "@/features/set-completion/components/set-completion-list-skeleton";
import { useBackNavigation } from "@/hooks/use-back-navigation";
import { LibraryPageHeader } from "@/features/library/components/library-page-header";
import { LibraryViewTabs } from "@/features/library/components/library-view-tabs";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { HOME_PATH, MOBILE_NAV_SCROLL_PADDING_CLASS } from "@/lib/constants/nav";
import {
  SET_CARDS_SCROLL_CLASS,
  SET_COMPLETION_COLLECTION_PARAM,
  SET_COMPLETION_FLAG,
  SET_COMPLETION_SCROLL_CLASS,
  SET_COMPLETION_SET_PARAM,
  setCompletionPath,
} from "@/lib/constants/set-completion";
import type { SetCardLocationState } from "@/lib/interfaces/set-completion";
import { cn } from "@/lib/utils";
import { setCompletionScopeOptions } from "@magic-vault/shared";
import { IconCards } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";

export default function SetsPage() {
  const { t } = useTranslation("collections");
  const { t: tHome } = useTranslation("home");
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { state } = useLocation();
  const { billing } = useBilling();
  const isEnabled = useFeatureFlag(SET_COMPLETION_FLAG);
  const { collections, activeCollection, isLoading } = useCollections();
  const requestedScope = params.get(SET_COMPLETION_COLLECTION_PARAM);
  const scopeOptions = setCompletionScopeOptions(collections, requestedScope, activeCollection?.guid);
  const scope = scopeOptions.find(({ value }) => value === requestedScope) ?? scopeOptions[0] ?? null;
  const collection = scope?.collection ?? null;
  const scopeName =
    scope?.includesAllCollections
      ? t("setCompletion.allCollections", { game: scope.collection.game?.name })
      : scope?.collection.name;
  const setCode = params.get(SET_COMPLETION_SET_PARAM);
  const { goal } = useSetCompletionParams();
  const listPath = scope ? setCompletionPath(scope.value, undefined, goal) : HOME_PATH;
  const goBack = useBackNavigation(listPath);
  const { data: openSet } = useSetCardsPage(scope?.value ?? "", setCode ?? "", isEnabled);

  if (billing && !isEnabled) return <Navigate to={HOME_PATH} replace />;

  const hasFullWidthCards = isEnabled && !isMobile && !!setCode && !!collection?.game;
  const setTitle = openSet?.name ?? setCode?.toUpperCase() ?? "";
  const collectionSelect = !setCode && scope && (
    <SetCompletionCollectionSelect
      options={scopeOptions}
      selected={scope}
      onSelect={(next) => navigate(setCompletionPath(next, undefined, goal), { replace: true })}
    />
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {setCode ? (
        isMobile ? (
          <MobilePageHeader title={setTitle} subtitle={scopeName} onBack={goBack} />
        ) : (
          <PageHeader
            title={setTitle}
            description={scopeName}
            backTo={(state as SetCardLocationState | null)?.setListPath ?? listPath}
            backLabel={t("setCompletion.back")}
            spansFullWidth
          />
        )
      ) : isMobile ? (
        <MobilePageHeader title={tHome("library.title")}>
          <LibraryViewTabs value="sets" />
        </MobilePageHeader>
      ) : (
        <LibraryPageHeader view="sets" description={t("setCompletion.subtitle")} actions={collectionSelect} />
      )}
      <div className={cn(
          SET_COMPLETION_SCROLL_CLASS,
          MOBILE_NAV_SCROLL_PADDING_CLASS,
          hasFullWidthCards && SET_CARDS_SCROLL_CLASS,
        )}>
        <div
          className={cn(
            "flex w-full flex-col",
            hasFullWidthCards ? "min-h-full" : "gap-4 p-4 md:gap-2 md:px-3 md:py-2",
          )}
        >
          {!isEnabled || (isLoading && !scope) ? (
            <SetCompletionListSkeleton />
          ) : !scope || !collection ? (
            <EmptyState
              icon={IconCards}
              title={t("setCompletion.noCollectionTitle")}
              description={t("setCompletion.noCollectionDescription")}
            />
          ) : setCode && collection.game ? (
            <SetCardsView
              key={`${scope.value}:${setCode}`}
              scope={scope.value}
              setCode={setCode}
              game={collection.game}
              showsCollectionPlaces={scope.includesAllCollections}
            />
          ) : (
            <SetCompletionList
              key={scope.value}
              scope={scope.value}
              collectionSelect={isMobile && collectionSelect}
            />
          )}
        </div>
      </div>
    </div>
  );
}
