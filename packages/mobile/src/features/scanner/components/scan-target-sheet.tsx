import { useTranslation } from "react-i18next";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { Sheet } from "@/components/ui/sheet";
import { SPACING } from "@/lib/constants/theme";
import type { ScanTargetSheetProps } from "@/lib/interfaces/scanner";

export function ScanTargetSheet({ visible, rows, onClose }: ScanTargetSheetProps) {
  const { t } = useTranslation();
  return (
    <Sheet visible={visible} onClose={onClose} title={t("scan.target.title")} contentContainerStyle={{ gap: SPACING.md }}>
      <ListGroup>
        {rows.map((row) => (
          <ListRow
            key={row.key}
            icon={row.icon}
            title={row.title}
            subtitle={row.value}
            subtitleNumberOfLines={0}
            disabled={!row.onPress}
            onPress={row.onPress}
          />
        ))}
      </ListGroup>
    </Sheet>
  );
}
