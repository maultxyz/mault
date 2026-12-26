import {
  builtInPresetGuidForHeaders,
  CSV_IMPORT_BUILT_IN_PRESETS,
  CSV_IMPORT_BUILT_IN_TEMPLATE_PREFIX,
  inferredMapping,
  mappingForTemplate,
  missingRequiredCsvFieldGroups,
  missingRequiredCsvFields,
  parseCsvTable,
  presetMapping,
  templateMatchesHeaders,
  type CsvImportMapping,
} from "@magic-vault/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { createPickImportTemplate, pickImportTemplatesQueryOptions } from "@/features/business/api/import-templates";
import { useBusinessAction } from "@/features/business/api/use-business-action";
import { useActiveOrgId } from "@/hooks/use-org";
import { PICK_IMPORT_AUTOMATIC_LAYOUT, PICK_IMPORT_TEMPLATE_TYPE } from "@/lib/constants/business";
import type { PickImportColumns } from "@/lib/interfaces/business";

export function usePickImportColumns(text: string): PickImportColumns {
  const { t } = useTranslation();
  const orgId = useActiveOrgId();
  const queryClient = useQueryClient();
  const { announce } = useBusinessAction();
  const templates = useQuery(pickImportTemplatesQueryOptions(orgId)).data;
  const [mapping, setMapping] = useState<CsvImportMapping | null>(null);
  const [layoutId, setLayoutId] = useState<string>(PICK_IMPORT_AUTOMATIC_LAYOUT);
  const [hasChosenColumns, setHasChosenColumns] = useState(false);
  const table = useMemo(() => parseCsvTable(text), [text]);
  const isTabular = table.headers.length >= 2 && table.rows.length > 0;

  useEffect(() => setHasChosenColumns(false), [table]);

  useEffect(() => {
    if (!isTabular) {
      setMapping(null);
      return;
    }
    if (hasChosenColumns) return;
    const savedLayout = templates?.find((template) => templateMatchesHeaders(template, table.headers));
    setLayoutId(
      savedLayout?.guid ||
        builtInPresetGuidForHeaders(PICK_IMPORT_TEMPLATE_TYPE, table.headers) ||
        PICK_IMPORT_AUTOMATIC_LAYOUT,
    );
    setMapping(
      savedLayout
        ? mappingForTemplate(savedLayout, table.headers, PICK_IMPORT_TEMPLATE_TYPE)
        : inferredMapping(PICK_IMPORT_TEMPLATE_TYPE, table.headers, table.rows),
    );
  }, [hasChosenColumns, isTabular, table, templates]);

  const change = (update: (current: CsvImportMapping) => CsvImportMapping) => {
    setHasChosenColumns(true);
    setMapping((current) => (current ? update(current) : current));
  };

  const chooseLayout = (nextLayoutId: string) => {
    const preset = CSV_IMPORT_BUILT_IN_PRESETS[PICK_IMPORT_TEMPLATE_TYPE].find(
      (candidate) => `${CSV_IMPORT_BUILT_IN_TEMPLATE_PREFIX}${candidate}` === nextLayoutId,
    );
    const template = templates?.find((candidate) => candidate.guid === nextLayoutId);
    setLayoutId(nextLayoutId);
    change(() =>
      preset
        ? presetMapping(PICK_IMPORT_TEMPLATE_TYPE, table.headers, table.rows, preset)
        : template
          ? mappingForTemplate(template, table.headers, PICK_IMPORT_TEMPLATE_TYPE)
          : inferredMapping(PICK_IMPORT_TEMPLATE_TYPE, table.headers, table.rows),
    );
  };

  const saveLayout = async (name: string) => {
    if (!mapping) return false;
    try {
      const { guid } = await createPickImportTemplate(name, { ...mapping, sourceHeaders: table.headers });
      setHasChosenColumns(true);
      setLayoutId(guid);
      announce(t("business.pickImport.templates.saved"), "success");
      void queryClient.invalidateQueries({ queryKey: pickImportTemplatesQueryOptions(orgId).queryKey });
      return true;
    } catch (error) {
      announce(error instanceof Error ? error.message : t("business.pickImport.templates.saveFailed"), "destructive");
      return false;
    }
  };

  return {
    table,
    isTabular,
    mapping,
    layoutId,
    templates: templates ?? [],
    missingFields: mapping ? missingRequiredCsvFields(PICK_IMPORT_TEMPLATE_TYPE, mapping) : [],
    missingFieldGroups: mapping ? missingRequiredCsvFieldGroups(PICK_IMPORT_TEMPLATE_TYPE, mapping) : [],
    chooseLayout,
    chooseColumn: (field, columnIndex) =>
      change((current) => {
        const columns = { ...current.columns };
        if (columnIndex === null) delete columns[field];
        else columns[field] = columnIndex;
        return { ...current, columns };
      }),
    chooseComposition: (composition) => change((current) => ({ ...current, composition })),
    saveLayout,
  };
}
