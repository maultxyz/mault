import { useOrg } from "@/features/companies/api/use-organization";
import { csvExportTemplatesQueryOptions } from "@/features/csv-export-templates/api/csv-export-templates";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import {
  allExportAdapters,
  customExportAdapter,
  supportsGame,
  type ExportAdapter,
} from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

export function useExportAdapters(gameKeys: readonly (string | null | undefined)[]): ExportAdapter[] {
  const { activeOrg } = useOrg();
  const isEnabled = useFeatureFlag("customCsvExports");
  const { data: templates } = useQuery(csvExportTemplatesQueryOptions(activeOrg?.id, isEnabled));
  return useMemo(() => {
    const customAdapters = isEnabled ? (templates ?? []).map(customExportAdapter) : [];
    return [...allExportAdapters, ...customAdapters].filter((adapter) =>
      gameKeys.every((key) => supportsGame(adapter, key ?? undefined)),
    );
  }, [isEnabled, templates, gameKeys]);
}
