import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as DocumentPicker from "expo-document-picker";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, View } from "react-native";
import { CardThumbnail } from "@/components/cards/card-thumbnail";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Skeleton } from "@/components/ui/skeleton";
import { Surface } from "@/components/ui/surface";
import { gameCardBackQueryOptions, removeGameCardBack, uploadGameCardBack } from "@/features/admin/api/games-admin";
import { SettingsSection } from "@/features/settings/components/settings-section";
import {
  GAME_CARD_BACK_MAX_BYTES,
  GAME_CARD_BACK_MIME_TYPES,
  GAME_CARD_BACK_PREVIEW_WIDTH,
} from "@/lib/constants/admin-cards";
import { CARD_ASPECT_RATIO } from "@/lib/constants/collections";
import { SPACING } from "@/lib/constants/theme";
import type { GameCardBackUpload, GamesCardBackSectionProps } from "@/lib/interfaces/admin-cards";

export function GamesCardBackSection({ game }: GamesCardBackSectionProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const cardBackOptions = gameCardBackQueryOptions(game.guid);
  const cardBack = useQuery(cardBackOptions);
  const [failure, setFailure] = useState<string | null>(null);

  const upload = useMutation({
    mutationFn: (image: GameCardBackUpload) => uploadGameCardBack(game.guid, image),
    onSuccess: (saved) => {
      queryClient.setQueryData(cardBackOptions.queryKey, saved);
      AccessibilityInfo.announceForAccessibility(t("admin.cards.gameForm.cardBack.uploaded"));
    },
    onError: () => setFailure(t("admin.cards.gameForm.cardBack.uploadError")),
  });

  const remove = useMutation({
    mutationFn: () => removeGameCardBack(game.guid),
    onSuccess: (saved) => {
      queryClient.setQueryData(cardBackOptions.queryKey, saved);
      AccessibilityInfo.announceForAccessibility(t("admin.cards.gameForm.cardBack.removed"));
    },
    onError: () => setFailure(t("admin.cards.gameForm.cardBack.removeError")),
  });

  const pickCardBack = async () => {
    setFailure(null);
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: GAME_CARD_BACK_MIME_TYPES, copyToCacheDirectory: true });
      const asset = result.canceled ? null : result.assets[0];
      if (!asset) return;
      const mimeType = asset.mimeType ?? "";
      if (!GAME_CARD_BACK_MIME_TYPES.includes(mimeType) || (asset.size != null && asset.size > GAME_CARD_BACK_MAX_BYTES)) {
        setFailure(t("admin.cards.gameForm.cardBack.uploadError"));
        return;
      }
      upload.mutate({ uri: asset.uri, fileName: asset.name, mimeType });
    } catch {
      setFailure(t("admin.cards.gameForm.cardBack.uploadError"));
    }
  };

  const imageDataUrl = cardBack.data?.imageDataUrl ?? null;
  const isBusy = upload.isPending || remove.isPending;

  return (
    <SettingsSection
      title={t("admin.cards.gameForm.cardBack.heading")}
      description={t("admin.cards.gameForm.cardBack.description")}
    >
      <Surface style={{ gap: SPACING.md }}>
        {failure ? <Callout tone="destructive" title={failure} /> : null}
        {cardBack.isLoading ? (
          <Skeleton width={GAME_CARD_BACK_PREVIEW_WIDTH} height={GAME_CARD_BACK_PREVIEW_WIDTH / CARD_ASPECT_RATIO} />
        ) : cardBack.isError ? (
          <Callout tone="destructive" title={t("admin.cards.gameForm.cardBack.loadError")} />
        ) : imageDataUrl ? (
          <CardThumbnail
            imageUrl={imageDataUrl}
            width={GAME_CARD_BACK_PREVIEW_WIDTH}
            accessibilityLabel={t("admin.cards.gameForm.cardBack.imageAlt", { name: game.name })}
          />
        ) : (
          <AppText size="sm" tone="secondary">
            {t("admin.cards.gameForm.cardBack.empty")}
          </AppText>
        )}
        {imageDataUrl && cardBack.data && !cardBack.data.isCurrent ? (
          <Callout tone="warning" title={t("admin.cards.gameForm.cardBack.outdated")} />
        ) : null}
        <View style={{ gap: SPACING.sm }}>
          <Button
            variant="secondary"
            icon="upload"
            label={
              upload.isPending
                ? t("admin.cards.gameForm.cardBack.uploading")
                : imageDataUrl
                  ? t("admin.cards.gameForm.cardBack.replace")
                  : t("admin.cards.gameForm.cardBack.upload")
            }
            disabled={isBusy || cardBack.isLoading}
            onPress={() => void pickCardBack()}
          />
          {imageDataUrl ? (
            <Button
              variant="secondary"
              icon="trash"
              label={t("admin.cards.gameForm.cardBack.remove")}
              disabled={isBusy}
              onPress={() => {
                setFailure(null);
                remove.mutate();
              }}
            />
          ) : null}
        </View>
      </Surface>
    </SettingsSection>
  );
}
