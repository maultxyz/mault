import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScannerPlatformPartSwatch } from "@/features/build/components/scanner-platform-part-swatch";
import { isScannerPlatformPanelPart } from "@/features/build/lib/scanner-platform";
import type { ScannerPlatformPartsTableProps } from "@/lib/interfaces/build";
import { useTranslation } from "react-i18next";

export function ScannerPlatformPartsTable({
  parts,
}: ScannerPlatformPartsTableProps) {
  const { t } = useTranslation("build");

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("scannerPlatform.columns.part")}</TableHead>
          <TableHead>{t("scannerPlatform.columns.plate")}</TableHead>
          <TableHead className="text-right">
            {t("scannerPlatform.columns.count")}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {parts.map((part) => (
          <TableRow key={part.key}>
            <TableCell>
              <span className="flex items-center gap-2">
                {isScannerPlatformPanelPart(part) && (
                  <ScannerPlatformPartSwatch partKey={part.key} />
                )}
                {part.partName}
              </span>
            </TableCell>
            <TableCell className="whitespace-nowrap">
              {t("printModel.plate", { plate: part.plate })}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {t("printModel.count", { count: part.count })}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
