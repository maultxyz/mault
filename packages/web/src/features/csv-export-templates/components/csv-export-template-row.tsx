import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { csvExportColumnHeader } from "@/features/csv-export-templates/lib/column-options";
import { CSV_EXPORT_TEMPLATE_ROW_SUMMARY_MAX_COLUMNS } from "@/lib/constants/csv-export-templates";
import type { CsvExportTemplateRowProps } from "@/lib/interfaces/csv-export-templates";
import { marketplaceByKey } from "@magic-vault/shared";
import { IconPencil, IconTrash } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function CsvExportTemplateRow({ template, game, onEdit, onDelete }: CsvExportTemplateRowProps) {
  const { t } = useTranslation("settings");
  const marketplace = marketplaceByKey(template.marketplace);
  const headers = template.columns.map((column) => csvExportColumnHeader(column, game));
  const shownHeaders = headers.slice(0, CSV_EXPORT_TEMPLATE_ROW_SUMMARY_MAX_COLUMNS);
  const hiddenCount = headers.length - shownHeaders.length;

  return (
    <li className="flex items-center gap-3 px-3 py-2">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{template.name}</p>
        <p className="truncate text-xs text-foreground/70">
          {template.gameName}
          {" · "}
          {marketplace && `${marketplace.name} · `}
          {shownHeaders.join(", ")}
          {hiddenCount > 0 && ` ${t("csvExports.list.moreColumns", { count: hiddenCount })}`}
        </p>
      </div>
      <ButtonGroup className="shrink-0">
        <Button
          size="icon"
          variant="outline"
          aria-label={t("csvExports.list.edit", { name: template.name })}
          title={t("csvExports.list.edit", { name: template.name })}
          onClick={() => onEdit(template)}
        >
          <IconPencil />
        </Button>
        <Button
          size="icon"
          variant="destructive"
          aria-label={t("csvExports.list.delete", { name: template.name })}
          title={t("csvExports.list.delete", { name: template.name })}
          onClick={() => onDelete(template)}
        >
          <IconTrash />
        </Button>
      </ButtonGroup>
    </li>
  );
}
