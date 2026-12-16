import { Button } from "@/components/ui/button";
import {
  COLLECTION_SELECTION_ISLAND_ACTIONS_CLASS,
  COLLECTION_SELECTION_ISLAND_BUTTON_CLASS,
  COLLECTION_SELECTION_ISLAND_CLASS,
  COLLECTION_SELECTION_ISLAND_LABEL_CLASS,
} from "@/lib/constants/collections";
import type { CollectionSelectionIslandProps } from "@/lib/interfaces/collections";
import { IconEraser, IconTrash } from "@tabler/icons-react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

export function CollectionSelectionIsland({
  selectedCount,
  allVisibleSelected,
  disabled,
  onToggleAllVisible,
  onClear,
  onEmpty,
  onDelete,
}: CollectionSelectionIslandProps) {
  const { t } = useTranslation("collections");
  if (selectedCount === 0) return null;
  return createPortal(
    <div role="status" className={COLLECTION_SELECTION_ISLAND_CLASS}>
      <span className={COLLECTION_SELECTION_ISLAND_LABEL_CLASS}>
        {t("selection.selected", { count: selectedCount })}
      </span>
      <div className={COLLECTION_SELECTION_ISLAND_ACTIONS_CLASS}>
        <Button
          variant="ghost"
          className={COLLECTION_SELECTION_ISLAND_BUTTON_CLASS}
          onClick={onToggleAllVisible}
        >
          {allVisibleSelected
            ? t("selection.deselectAll")
            : t("selection.selectAll")}
        </Button>
        <Button
          variant="ghost"
          className={COLLECTION_SELECTION_ISLAND_BUTTON_CLASS}
          onClick={onClear}
        >
          {t("selection.clear")}
        </Button>
        <Button
          variant="ghost"
          className={COLLECTION_SELECTION_ISLAND_BUTTON_CLASS}
          disabled={disabled}
          onClick={onEmpty}
        >
          <IconEraser />
          {t("selection.empty")}
        </Button>
        <Button variant="destructive" disabled={disabled} onClick={onDelete}>
          <IconTrash />
          {t("selection.delete")}
        </Button>
      </div>
    </div>,
    document.body,
  );
}
