import type { TFunction } from "i18next";
import { Alert } from "react-native";
import {
  exportFilename,
  PRICE_SOURCE_EXPORT_LABELS,
  UNMATCHED_EXPORT_CARDS_FILENAME_SLUG,
  unmatchedExportCardCount,
  unmatchedExportCardsCsv,
  type ExportAdapter,
  type UnmatchedExportCard,
} from "@magic-vault/shared";
import { shareCsv } from "@/features/cards/lib/share-csv";
import { UNMATCHED_EXPORT_CARDS_ALERT_MAX_CARDS } from "@/lib/constants/card-export";

export async function warnAboutUnmatchedExportCards(
  adapter: ExportAdapter,
  cards: UnmatchedExportCard[],
  exportSlug: string,
  t: TFunction,
): Promise<void> {
  if (!adapter.productMatch || cards.length === 0) return;
  const source = PRICE_SOURCE_EXPORT_LABELS[adapter.productMatch.source];
  const lines = cards
    .slice(0, UNMATCHED_EXPORT_CARDS_ALERT_MAX_CARDS)
    .map(({ quantity, name, setName, number, finish }) =>
      t("export.unmatchedCards.card", {
        quantity,
        card: [name, setName, number && `#${number}`, finish].filter(Boolean).join(" · "),
      }),
    );
  const hiddenCount = cards.length - lines.length;
  if (hiddenCount > 0) lines.push(t("export.unmatchedCards.more", { count: hiddenCount }));
  const sharesList = await new Promise<boolean>((resolve) =>
    Alert.alert(
      t("export.unmatchedCards.title", { count: unmatchedExportCardCount(cards), source }),
      `${t("export.unmatchedCards.description", { source })}\n\n${lines.join("\n")}`,
      [
        { text: t("export.unmatchedCards.done"), style: "cancel", onPress: () => resolve(false) },
        { text: t("export.unmatchedCards.shareList"), onPress: () => resolve(true) },
      ],
      { cancelable: false },
    ),
  );
  if (!sharesList) return;
  await shareCsv(
    unmatchedExportCardsCsv(cards),
    exportFilename({ filenameSlug: UNMATCHED_EXPORT_CARDS_FILENAME_SLUG }, exportSlug),
  );
}
