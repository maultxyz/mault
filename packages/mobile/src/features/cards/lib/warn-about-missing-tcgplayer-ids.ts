import type { TFunction } from "i18next";
import { Alert } from "react-native";
import {
  CARDS_WITHOUT_TCGPLAYER_ID_FILENAME_SLUG,
  cardsWithoutTcgplayerId,
  cardsWithoutTcgplayerIdCount,
  cardsWithoutTcgplayerIdCsv,
  exportFilename,
  type ExportAdapter,
} from "@magic-vault/shared";
import { shareCsv } from "@/features/cards/lib/share-csv";
import { MISSING_TCGPLAYER_IDS_ALERT_MAX_CARDS } from "@/lib/constants/card-export";

export async function warnAboutMissingTcgplayerIds(
  adapter: ExportAdapter,
  csv: string,
  exportSlug: string,
  t: TFunction,
): Promise<void> {
  if (!adapter.usesTcgplayerSkus) return;
  const cards = cardsWithoutTcgplayerId(adapter, csv);
  if (cards.length === 0) return;
  const lines = cards
    .slice(0, MISSING_TCGPLAYER_IDS_ALERT_MAX_CARDS)
    .map(({ quantity, name, setName, number }) =>
      t("export.missingTcgplayerIds.card", {
        quantity,
        card: [name, setName, number && `#${number}`].filter(Boolean).join(" · "),
      }),
    );
  const hiddenCount = cards.length - lines.length;
  if (hiddenCount > 0) lines.push(t("export.missingTcgplayerIds.more", { count: hiddenCount }));
  const sharesList = await new Promise<boolean>((resolve) =>
    Alert.alert(
      t("export.missingTcgplayerIds.title", { count: cardsWithoutTcgplayerIdCount(cards) }),
      `${t("export.missingTcgplayerIds.description")}\n\n${lines.join("\n")}`,
      [
        { text: t("export.missingTcgplayerIds.done"), style: "cancel", onPress: () => resolve(false) },
        { text: t("export.missingTcgplayerIds.shareList"), onPress: () => resolve(true) },
      ],
      { cancelable: false },
    ),
  );
  if (!sharesList) return;
  await shareCsv(
    cardsWithoutTcgplayerIdCsv(cards),
    exportFilename({ filenameSlug: CARDS_WITHOUT_TCGPLAYER_ID_FILENAME_SLUG }, exportSlug),
  );
}
