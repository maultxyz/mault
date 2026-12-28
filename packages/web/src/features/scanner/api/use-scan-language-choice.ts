import { useCollections } from "@/features/collections/api/use-collections";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { gameLanguagesQueryOptions } from "@/features/games/api/games";
import { EMPTY_LANGUAGES } from "@/lib/constants/languages";
import type { ScanLanguageChoice } from "@/lib/interfaces/scanner";
import {
  collectionEditWithMatchLanguageToggled,
  matchLanguageOptionValues,
  matchLanguagesSummary,
} from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export function useScanLanguageChoice(): ScanLanguageChoice | null {
  const { t } = useTranslation("scanner");
  const isEnabled = useFeatureFlag("collectionMatchLanguages");
  const { activeCollection, updateCollection } = useCollections();
  const { data: languages = EMPTY_LANGUAGES } = useQuery({
    ...gameLanguagesQueryOptions(activeCollection?.game?.guid),
    enabled: isEnabled && !!activeCollection?.game,
  });
  if (!isEnabled || !activeCollection?.game || languages.length <= 1) return null;
  return {
    languages,
    selected: matchLanguageOptionValues(activeCollection),
    summary: matchLanguagesSummary(activeCollection, t("scannerControls.everyLanguage")),
    toggle: (option) =>
      void updateCollection(
        activeCollection.guid,
        collectionEditWithMatchLanguageToggled(activeCollection, option),
      ).catch(() => {}),
  };
}
