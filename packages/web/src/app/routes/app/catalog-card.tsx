import { MobilePageHeader } from "@/components/mobile-page-header";
import { Button } from "@/components/ui/button";
import { CardDetailViewModeMenu } from "@/features/cards/components/card-detail-view-mode-menu";
import { CatalogCardDetails } from "@/features/search/components/catalog-card-details";
import { CatalogCardSearchButton } from "@/features/search/components/catalog-card-search-button";
import { useCardDetailViewMode } from "@/hooks/use-card-detail-view-mode";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { CARD_DETAIL_TOP_BAR_CLASS } from "@/lib/constants/cards";
import {
  CATALOG_PRINTING_QUERY_PARAM,
  SEARCH_QUERY_PARAM,
  searchPathFor,
  selectedCatalogPrintingId,
} from "@/lib/constants/search";
import type { CatalogCardLocationState, CatalogCardTopBarState } from "@/lib/interfaces/search";
import type { PlayingCard } from "@magic-vault/shared";
import { IconArrowLeft } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useLocation, useParams, useSearchParams } from "react-router-dom";

export default function CatalogCardPage() {
  const { t } = useTranslation("common");
  const isMobile = useIsMobile();
  const [viewMode] = useCardDetailViewMode();
  const { gameKey = "", cardId = "" } = useParams<{ gameKey: string; cardId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const { returnPath, overlayPath } = (location.state as CatalogCardLocationState | null) ?? {};
  const searchQuery = searchParams.get(SEARCH_QUERY_PARAM) ?? "";
  const backTo = returnPath ?? searchPathFor(searchQuery);
  const backLabel = t("mobileMenu.back");

  if (overlayPath && (isMobile || viewMode !== "page")) return <Navigate to={overlayPath} replace />;

  const selectPrinting = (printing: PlayingCard) =>
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (printing.id === cardId) next.delete(CATALOG_PRINTING_QUERY_PARAM);
        else next.set(CATALOG_PRINTING_QUERY_PARAM, printing.id);
        return next;
      },
      { state: location.state },
    );

  const renderTopBar = ({ title, hasCard, isTitleScrolledPast, topBarTitle }: CatalogCardTopBarState) => {
    const searchButton = <CatalogCardSearchButton query={searchQuery} compact={isTitleScrolledPast} />;
    return isMobile ? (
      <MobilePageHeader
        title={title}
        titleVisuallyHidden
        backTo={backTo}
        backRowContent={
          <>
            {topBarTitle}
            {searchButton}
          </>
        }
      />
    ) : (
      <div className={CARD_DETAIL_TOP_BAR_CLASS}>
        <Button
          variant="ghost"
          size="icon"
          className="shrink-0"
          aria-label={backLabel}
          title={backLabel}
          nativeButton={false}
          render={<Link to={backTo} />}
        >
          <IconArrowLeft />
        </Button>
        {overlayPath && <CardDetailViewModeMenu />}
        {topBarTitle}
        {searchButton}
        {!hasCard && <h1 className="sr-only">{title}</h1>}
      </div>
    );
  };

  return (
    <CatalogCardDetails
      gameKey={gameKey}
      listedCardId={cardId}
      selectedCardId={selectedCatalogPrintingId(searchParams, cardId)}
      onSelectPrinting={selectPrinting}
      titleTag={isMobile ? "p" : "h1"}
      renderTopBar={renderTopBar}
    />
  );
}
