import { splitExportAdapters, type ExportAdapter } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { SPACING } from "@/lib/constants/theme";
import type { ExportFormatGroupsProps } from "@/lib/interfaces/cards";

export function ExportFormatGroups({ adapters, disabled, onExport }: ExportFormatGroupsProps) {
  const { t } = useTranslation();
  const { builtIn, custom } = splitExportAdapters(adapters);
  const rows = (group: ExportAdapter[]) => (
    <ListGroup>
      {group.map((adapter) => (
        <ListRow key={adapter.key} icon="upload" title={adapter.label} disabled={disabled} onPress={() => onExport(adapter)} />
      ))}
    </ListGroup>
  );

  if (custom.length === 0) return rows(builtIn);

  return (
    <View style={{ gap: SPACING.md }}>
      {[
        { key: "builtIn", title: t("export.builtInFormats"), group: builtIn },
        { key: "custom", title: t("export.customFormats"), group: custom },
      ].map((section) => (
        <View key={section.key} style={{ gap: SPACING.xs }}>
          <AppText size="sm" tone="secondary" weight="semibold" accessibilityRole="header">
            {section.title}
          </AppText>
          {rows(section.group)}
        </View>
      ))}
    </View>
  );
}
