import { scanRuleFieldDefinitions } from "@magic-vault/shared";
import { SettingsSection } from "@/components/settings-section";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useScanRuleFieldLabels } from "@/features/bins/api/use-scan-rule-field-labels";
import type { GameDefaultFieldsEditorProps } from "@/lib/interfaces/games";
import type { GameFormValues } from "@/schemas/games.schema";
import { useMemo } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function GameDefaultFieldsEditor({ foilTypes }: GameDefaultFieldsEditorProps) {
  const { t } = useTranslation("games");
  const { control } = useFormContext<GameFormValues>();
  const gameKey = useWatch({ control, name: "key" });
  const labels = useScanRuleFieldLabels();
  const defaultFields = useMemo(
    () => scanRuleFieldDefinitions(foilTypes, gameKey || null, labels),
    [foilTypes, gameKey, labels],
  );

  return (
    <SettingsSection
      heading={t("defaultFieldsEditor.heading")}
      description={t("defaultFieldsEditor.description")}
    >
      <Controller
        control={control}
        name="deprecatedDefaultFields"
        render={({ field }) => (
          <Table className="text-xs">
            <TableHeader>
              <TableRow>
                <TableHead>{t("fieldDefinitionsEditor.columns.label")}</TableHead>
                <TableHead>{t("fieldDefinitionsEditor.columns.key")}</TableHead>
                <TableHead>{t("fieldDefinitionsEditor.columns.type")}</TableHead>
                <TableHead className="w-28">{t("defaultFieldsEditor.columns.deprecated")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {defaultFields.map((definition) => (
                <TableRow key={definition.field}>
                  <TableCell>{definition.label}</TableCell>
                  <TableCell className="font-mono">{definition.field}</TableCell>
                  <TableCell>{t(`fieldTypes.${definition.type}`)}</TableCell>
                  <TableCell>
                    <Checkbox
                      aria-label={t("defaultFieldsEditor.deprecateField", {
                        name: definition.label,
                      })}
                      checked={field.value.includes(definition.field)}
                      onCheckedChange={(checked) =>
                        field.onChange(
                          checked === true
                            ? [...field.value, definition.field]
                            : field.value.filter((key) => key !== definition.field),
                        )
                      }
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      />
    </SettingsSection>
  );
}
