import { MobileListRow } from "@/components/mobile-list-row";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { gameLanguagesQueryOptions, gamesQueryOptions } from "@/features/games/api/games";
import { useScannedCards } from "@/features/scanner/api/use-scanned-cards";
import { MobileScanOptionSheet } from "@/features/scanner/components/mobile-scan-option-sheet";
import { MOBILE_LIST_CLASS } from "@/lib/constants/nav";
import { EMPTY_LANGUAGES } from "@/lib/constants/languages";
import type { MobileScanPileTargetSheetProps } from "@/lib/interfaces/scanner";
import { CARD_SEARCH_ALL_LANGUAGES, LANGUAGE_LABELS, sessionFoilTypeForGame } from "@magic-vault/shared";
import { IconCards, IconDeviceGamepad2, IconLanguage } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function MobileScanPileTargetSheet({ open, onOpenChange, scanPile, onOpenPile }: MobileScanPileTargetSheetProps) {
  const { t } = useTranslation("scanner");
  const [gamesOpen, setGamesOpen] = useState(false);
  const [languagesOpen, setLanguagesOpen] = useState(false);
  const { data: games = [] } = useQuery(gamesQueryOptions);
  const { data: languages = EMPTY_LANGUAGES } = useQuery(gameLanguagesQueryOptions(scanPile.game?.guid));
  const { forceFoilType, setForceFoilType } = useScannedCards();
  const scope = scanPile.scope;
  const chooseGame = (gameKey: string) => {
    const foilTypes = games.find((game) => game.key === gameKey)?.foilTypes ?? [];
    setForceFoilType(sessionFoilTypeForGame(forceFoilType, foilTypes));
    scanPile.setGame(gameKey);
  };
  const languageLabel = (lang: string) =>
    lang === CARD_SEARCH_ALL_LANGUAGES ? t("scanPile.allLanguages") : (LANGUAGE_LABELS[lang] ?? lang);
  const reopenAfter = (setOpen: (open: boolean) => void) => (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) onOpenChange(true);
  };
  const languageOptions = [
    ...(languages.length > 1 ? [CARD_SEARCH_ALL_LANGUAGES] : []),
    ...languages,
  ].map((lang) => ({ value: lang, label: languageLabel(lang) }));

  return (
    <>
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="data-[vaul-drawer-direction=bottom]:max-h-[85dvh]">
          <div className="flex min-h-0 flex-col gap-3 overflow-y-auto px-5 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <DrawerTitle className="font-heading text-base font-semibold text-foreground">
              {t("mobileScan.target.title")}
            </DrawerTitle>
            <div className={MOBILE_LIST_CLASS}>
              <MobileListRow
                icon={<IconDeviceGamepad2 />}
                label={t("scanPile.game")}
                value={scanPile.game?.name ?? t("scanPile.chooseGame")}
                onClick={() => {
                  onOpenChange(false);
                  setGamesOpen(true);
                }}
              />
              <MobileListRow
                icon={<IconLanguage />}
                label={t("scanPile.language")}
                value={scope ? languageLabel(scope.lang) : undefined}
                disabled={!scanPile.game || languageOptions.length < 2}
                onClick={() => {
                  onOpenChange(false);
                  setLanguagesOpen(true);
                }}
              />
              <MobileListRow
                icon={<IconCards />}
                label={t("scanPile.title")}
                value={t("scanPile.summary", { count: scanPile.cards.length })}
                onClick={() => {
                  onOpenChange(false);
                  onOpenPile();
                }}
              />
            </div>
          </div>
        </DrawerContent>
      </Drawer>
      <MobileScanOptionSheet
        open={gamesOpen}
        onOpenChange={reopenAfter(setGamesOpen)}
        title={t("scanPile.chooseGame")}
        options={games.filter((game) => game.isActive).map((game) => ({ value: game.key, label: game.name }))}
        selectedValue={scope?.gameKey}
        onSelect={chooseGame}
      />
      <MobileScanOptionSheet
        open={languagesOpen}
        onOpenChange={reopenAfter(setLanguagesOpen)}
        title={t("scanPile.language")}
        description={t("scanPile.languageDescription")}
        options={languageOptions}
        selectedValue={scope?.lang}
        onSelect={(lang) => {
          if (scope) scanPile.setScope({ gameKey: scope.gameKey, lang });
        }}
      />
    </>
  );
}
