import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { usePricedCollectionOptions } from "@/features/business/api/use-priced-collection-options";
import { RepricePreview } from "@/features/business/components/reprice-preview";
import {
  REPRICE_ALL_COLLECTIONS_OPTION,
  REPRICE_ALL_INVENTORY_SCOPE,
} from "@/lib/constants/business";
import type { RepriceDialogProps } from "@/lib/interfaces/business";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";

export function RepriceDialog({ open, onOpenChange }: RepriceDialogProps) {
  const { t } = useTranslation("business");
  const collectionId = useId();
  const { isEnabled: canChooseCollection, options } = usePricedCollectionOptions();
  const [collectionGuid, setCollectionGuid] = useState(REPRICE_ALL_COLLECTIONS_OPTION);
  const collection = options.find((option) => option.guid === collectionGuid);
  const changeOpen = (isOpen: boolean) => {
    if (!isOpen) setCollectionGuid(REPRICE_ALL_COLLECTIONS_OPTION);
    onOpenChange(isOpen);
  };
  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("reprice.title")}</DialogTitle>
          <DialogDescription>{t("reprice.description")}</DialogDescription>
        </DialogHeader>
        {canChooseCollection && (
          <Field className="md:w-64">
            <FieldLabel htmlFor={collectionId}>{t("reprice.collection")}</FieldLabel>
            <Select
              value={collection?.guid ?? REPRICE_ALL_COLLECTIONS_OPTION}
              onValueChange={(value) => setCollectionGuid(value ?? REPRICE_ALL_COLLECTIONS_OPTION)}
            >
              <SelectTrigger id={collectionId} className="w-full">
                <SelectValue>{collection?.name ?? t("reprice.allCollections")}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={REPRICE_ALL_COLLECTIONS_OPTION}>{t("reprice.allCollections")}</SelectItem>
                {options.map((option) => (
                  <SelectItem key={option.guid} value={option.guid}>
                    {option.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}
        {open && (
          <RepricePreview
            key={collection?.guid ?? REPRICE_ALL_COLLECTIONS_OPTION}
            scope={collection ? { collectionGuid: collection.guid } : REPRICE_ALL_INVENTORY_SCOPE}
            onDone={() => changeOpen(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
