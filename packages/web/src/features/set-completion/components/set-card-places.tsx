import { Badge } from "@/components/ui/badge";
import type { SetCardPlacesProps } from "@/lib/interfaces/set-completion";
import { SET_CARD_PLACES_SHOWN_MAX } from "@magic-vault/shared";
import { IconAlbum, IconBox } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function SetCardPlaces({ places }: SetCardPlacesProps) {
  const { t } = useTranslation("collections");
  const hiddenCount = places.length - SET_CARD_PLACES_SHOWN_MAX;
  if (places.length === 0) return null;
  return (
    <span className="ml-auto flex min-w-0 max-w-full flex-col items-end gap-1">
      {places.slice(0, SET_CARD_PLACES_SHOWN_MAX).map(({ kind, guid, name, copies }) => (
        <Badge key={guid} variant="secondary" className="min-w-0 max-w-full shrink shadow-md" title={name}>
          {kind === "storage" ? <IconBox aria-hidden /> : <IconAlbum aria-hidden />}
          <span className="sr-only">{t(`setCompletion.place.${kind}`)}: </span>
          <span className="truncate">{name}</span>
          {places.length > 1 && <span className="shrink-0 tabular-nums">×{copies}</span>}
        </Badge>
      ))}
      {hiddenCount > 0 && (
        <Badge variant="secondary" className="max-w-full shadow-md">
          <span className="truncate">{t("setCompletion.morePlaces", { count: hiddenCount })}</span>
        </Badge>
      )}
    </span>
  );
}
