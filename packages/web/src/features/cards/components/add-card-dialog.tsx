import { Label } from "@/components/ui/label";
import { DynamicDialog } from "@/components/ui/responsive-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAddManualCard } from "@/features/cards/api/use-add-manual-card";
import { CardSearchPicker } from "@/features/cards/components/card-search-picker";
import { useCollections } from "@/features/collections/api/use-collections";
import type { AddCardDialogProps } from "@/lib/interfaces/cards";
import type { PlayingCard } from "@magic-vault/shared";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { PrivateLockIcon } from "@/components/private-lock-icon";
import { PrivateName } from "@/components/private-name";

export function AddCardDialog({
  open,
  onOpenChange,
  collectionGuid,
  locationGuid,
  addsToIntakeLot,
  initialQuery = "",
}: AddCardDialogProps) {
  const { t } = useTranslation("cards");
  const { collections, activeCollection } = useCollections();
  const { addCard, isAdding } = useAddManualCard();
  const [pickedGuid, setPickedGuid] = useState<string | null>(null);
  const collectionSelectId = useId();
  const targetGuid =
    collectionGuid ??
    pickedGuid ??
    activeCollection?.guid ??
    collections[0]?.guid;
  const collectionName = (guid: string | undefined) =>
    collections.find((c) => c.guid === guid)?.name ?? "";

  const handleSelect = async (card: PlayingCard) => {
    if (!targetGuid || isAdding) return;
    const added = await addCard({
      collectionGuid: targetGuid,
      card,
      locationGuid,
      addsToIntakeLot,
    });
    if (added && !addsToIntakeLot) onOpenChange(false);
  };

  return (
    <DynamicDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t("addCard.title")}
      description={t("addCard.description")}
      className="sm:max-w-2xl data-[vaul-drawer-direction=bottom]:max-h-[90dvh]"
    >
      <div className="flex min-h-0 flex-1 flex-col gap-3">
        {collectionGuid && !locationGuid && !addsToIntakeLot && (
          <p className="text-xs text-foreground/70 max-md:hidden">
            {t("externalCardDrop.hint")}
          </p>
        )}
        {!collectionGuid && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={collectionSelectId}>{t("addCard.collection")}</Label>
            <Select
              value={targetGuid ?? null}
              onValueChange={(value) => setPickedGuid(value as string)}
            >
              <SelectTrigger id={collectionSelectId} className="w-full">
                <SelectValue>
                  <PrivateName
                    name={collectionName(targetGuid)}
                    isPrivate={collections.find((c) => c.guid === targetGuid)?.isPrivate}
                  />
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {collections.map((collection) => (
                  <SelectItem key={collection.guid} value={collection.guid}>
                    {collection.name}
                    <PrivateLockIcon isPrivate={collection.isPrivate} />
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        <CardSearchPicker
          key={`${targetGuid}:${initialQuery}`}
          collectionGuid={targetGuid}
          initialQuery={initialQuery}
          disabled={isAdding || !targetGuid}
          onSelect={(card) => void handleSelect(card)}
        />
      </div>
    </DynamicDialog>
  );
}
