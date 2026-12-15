import {
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import type { ExportFormatMenuItemsProps } from "@/lib/interfaces/csv-export-templates";
import { splitExportAdapters } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function ExportFormatMenuItems({ adapters, onSelect }: ExportFormatMenuItemsProps) {
  const { t } = useTranslation("common");
  const { builtIn, custom } = splitExportAdapters(adapters);
  const items = (group: typeof adapters) =>
    group.map((adapter) => (
      <DropdownMenuItem key={adapter.key} onClick={() => onSelect(adapter)}>
        {adapter.label}
      </DropdownMenuItem>
    ));

  if (custom.length === 0) return items(builtIn);

  return (
    <>
      <DropdownMenuGroup>
        <DropdownMenuLabel>{t("exportFormats.builtIn")}</DropdownMenuLabel>
        {items(builtIn)}
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <DropdownMenuGroup>
        <DropdownMenuLabel>{t("exportFormats.custom")}</DropdownMenuLabel>
        {items(custom)}
      </DropdownMenuGroup>
    </>
  );
}
