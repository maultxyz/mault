import { useCardDetailViewMode } from "@/hooks/use-card-detail-view-mode";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { catalogCardPath } from "@/lib/constants/search";
import { SET_COMPLETION_OPEN_CARD_PARAM } from "@/lib/constants/set-completion";
import type { CatalogCardLocationState } from "@/lib/interfaces/search";
import type { SetCardLocationState } from "@/lib/interfaces/set-completion";
import { useLocation, useNavigate } from "react-router-dom";

export function useSetCardDetailLinks(gameKey: string) {
  const navigate = useNavigate();
  const { pathname, search, state } = useLocation();
  const isMobile = useIsMobile();
  const [viewMode] = useCardDetailViewMode();
  const opensOnPage = !isMobile && viewMode === "page";
  const openCardId = new URLSearchParams(search).get(SET_COMPLETION_OPEN_CARD_PARAM);

  const setPath = (cardId: string | null) => {
    const params = new URLSearchParams(search);
    if (cardId) params.set(SET_COMPLETION_OPEN_CARD_PARAM, cardId);
    else params.delete(SET_COMPLETION_OPEN_CARD_PARAM);
    return `${pathname}?${params}`;
  };
  const cardLink = (cardId: string): { to: string; state: CatalogCardLocationState | SetCardLocationState } =>
    opensOnPage
      ? {
          to: catalogCardPath(gameKey, cardId, ""),
          state: { returnPath: setPath(null), overlayPath: setPath(cardId) },
        }
      : { to: setPath(cardId), state: { ...(state as SetCardLocationState | null), isOpenedFromSet: true } };
  const closeCard = () => {
    if ((state as SetCardLocationState | null)?.isOpenedFromSet) navigate(-1);
    else navigate(setPath(null), { replace: true });
  };

  return { openCardId, opensOnPage, cardLink, closeCard };
}
