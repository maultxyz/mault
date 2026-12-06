import { loadCardLanguagePrintingAvailability } from "@/features/collections/api/collections";
import type {
  LanguagePrintingCheckOptions,
  UnavailableLanguageChoice,
} from "@/lib/interfaces/cards";
import { checkLanguagePrintingAvailability } from "@magic-vault/shared";
import { useEffect, useRef, useState } from "react";

export function useLanguagePrintingCheck({
  collectionGuid,
  scanId,
  onLanguageAvailable,
}: LanguagePrintingCheckOptions) {
  const [unavailableChoice, setUnavailableChoice] =
    useState<UnavailableLanguageChoice | null>(null);
  const latestRequestRef = useRef(0);

  useEffect(() => {
    latestRequestRef.current += 1;
  }, [scanId]);

  const chooseLanguage = async (language: string): Promise<boolean | null> => {
    const requestId = ++latestRequestRef.current;
    if (!collectionGuid || !scanId) {
      setUnavailableChoice(null);
      onLanguageAvailable(language);
      return true;
    }
    const isAvailable = await checkLanguagePrintingAvailability(() =>
      loadCardLanguagePrintingAvailability(collectionGuid, scanId, language),
    );
    if (requestId !== latestRequestRef.current) return null;
    if (!isAvailable) {
      setUnavailableChoice({ scanId, language });
      return false;
    }
    setUnavailableChoice(null);
    onLanguageAvailable(language);
    return true;
  };

  return {
    chooseLanguage,
    unavailableLanguage:
      unavailableChoice && unavailableChoice.scanId === scanId ? unavailableChoice.language : null,
  };
}
