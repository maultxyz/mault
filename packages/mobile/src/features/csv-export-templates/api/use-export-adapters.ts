import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import {
  allExportAdapters,
  customExportAdapter,
  supportsGame,
  type ExportAdapter,
} from "@magic-vault/shared";
import { csvExportTemplatesQueryOptions } from "@/features/csv-export-templates/api/csv-export-templates";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";

export function useExportAdapters(gameKeys: readonly (string | null | undefined)[]): ExportAdapter[] {
  const orgId = useActiveOrgId();
  const billing = useQuery(billingQueryOptions(orgId));
  const isEnabled = billing.data?.featureFlags?.customCsvExports === true;
  const { data: templates } = useQuery(csvExportTemplatesQueryOptions(orgId, isEnabled));
  return useMemo(() => {
    const customAdapters = isEnabled ? (templates ?? []).map(customExportAdapter) : [];
    return [...allExportAdapters, ...customAdapters].filter((adapter) =>
      gameKeys.every((key) => supportsGame(adapter, key ?? undefined)),
    );
  }, [isEnabled, templates, gameKeys]);
}
