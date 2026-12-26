import { Redirect, useLocalSearchParams } from "expo-router";
import { useCsvExportTemplatesEnabled } from "@/features/csv-export-templates/api/use-csv-export-templates-enabled";
import { CsvExportTemplateEditor } from "@/features/csv-export-templates/components/csv-export-template-editor";

export default function ExportTemplateScreen() {
  const { guid } = useLocalSearchParams<{ guid?: string }>();
  const isEnabled = useCsvExportTemplatesEnabled();
  if (!isEnabled) return <Redirect href="/settings" />;
  return <CsvExportTemplateEditor templateGuid={guid ?? null} />;
}
