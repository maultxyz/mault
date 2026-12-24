import { useTranslation } from "react-i18next";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { Sheet } from "@/components/ui/sheet";
import type { ExportedCardsSheetProps } from "@/lib/interfaces/cards";

export function ExportedCardsSheet({ visible, count, onMove, onDelete, onKeep }: ExportedCardsSheetProps) {
  const { t } = useTranslation();
  return (
    <Sheet
      visible={visible}
      onClose={onKeep}
      title={t("export.done.title", { count })}
      description={t("export.done.description", { count })}
    >
      <ListGroup>
        {onMove ? <ListRow icon="transfer" title={t("storage.moveToLocation")} onPress={onMove} /> : null}
        <ListRow icon="check" title={t("export.done.keep", { count })} onPress={onKeep} />
        <ListRow icon="trash" tone="destructive" title={t("export.done.delete", { count })} onPress={onDelete} />
      </ListGroup>
    </Sheet>
  );
}
