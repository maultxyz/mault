import { Callout } from "@/components/callout";
import { CardImage } from "@/components/card-image";
import { SettingsSection } from "@/components/settings-section";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  gameCardBackQueryOptions,
  removeGameCardBack,
  uploadGameCardBack,
} from "@/features/games/api/games";
import { GAME_CARD_BACK_ACCEPT } from "@/lib/constants/games";
import type { GameCardBackSectionProps } from "@/lib/interfaces/games";
import { toast } from "@/lib/toast";
import { IconTrash, IconUpload } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";
import { useTranslation } from "react-i18next";

export function GameCardBackSection({ game }: GameCardBackSectionProps) {
  const { t } = useTranslation("games");
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const cardBackOptions = gameCardBackQueryOptions(game.guid);
  const { data: cardBack, isLoading, isError } = useQuery(cardBackOptions);

  const upload = useMutation({
    mutationFn: (image: File) => uploadGameCardBack(game.guid, image),
    onSuccess: (result) => {
      queryClient.setQueryData(cardBackOptions.queryKey, result.data ?? null);
      toast.success(t("gameForm.cardBack.uploaded"));
    },
    onError: () => toast.error(t("gameForm.cardBack.uploadError")),
  });

  const remove = useMutation({
    mutationFn: () => removeGameCardBack(game.guid),
    onSuccess: (result) => {
      queryClient.setQueryData(cardBackOptions.queryKey, result.data ?? null);
      toast.success(t("gameForm.cardBack.removed"));
    },
    onError: () => toast.error(t("gameForm.cardBack.removeError")),
  });

  const isBusy = upload.isPending || remove.isPending;
  const imageDataUrl = cardBack?.imageDataUrl ?? null;

  return (
    <SettingsSection
      heading={t("gameForm.cardBack.heading")}
      description={t("gameForm.cardBack.description")}
      action={
        <div className="flex gap-1.5">
          {imageDataUrl && (
            <Button
              variant="ghost"
              disabled={isBusy}
              onClick={() => remove.mutate()}
            >
              <IconTrash />
              {t("gameForm.cardBack.remove")}
            </Button>
          )}
          <Button
            variant="outline"
            disabled={isBusy}
            onClick={() => inputRef.current?.click()}
          >
            <IconUpload />
            {upload.isPending
              ? t("gameForm.cardBack.uploading")
              : imageDataUrl
                ? t("gameForm.cardBack.replace")
                : t("gameForm.cardBack.upload")}
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept={GAME_CARD_BACK_ACCEPT}
            className="hidden"
            aria-label={t("gameForm.cardBack.upload")}
            onChange={(event) => {
              const image = event.target.files?.[0];
              if (image) upload.mutate(image);
              event.target.value = "";
            }}
          />
        </div>
      }
    >
      <div className="flex flex-col gap-3 md:gap-2">
        {isLoading && <Skeleton className="aspect-[5/7] w-32 rounded-lg" />}
        {isError && (
          <p role="alert" className="text-sm text-destructive">
            {t("gameForm.cardBack.loadError")}
          </p>
        )}
        {cardBack && !imageDataUrl && (
          <p className="text-sm text-foreground/70">
            {t("gameForm.cardBack.empty")}
          </p>
        )}
        {imageDataUrl && (
          <div className="aspect-[5/7] w-32">
            <CardImage
              src={imageDataUrl}
              alt={t("gameForm.cardBack.imageAlt", { name: game.name })}
              className="rounded-lg"
              fit="fill"
            />
          </div>
        )}
        {imageDataUrl && !cardBack?.isCurrent && (
          <Callout variant="warning">{t("gameForm.cardBack.outdated")}</Callout>
        )}
      </div>
    </SettingsSection>
  );
}
