import type { z } from "zod";
import type {
  CSV_EXPORT_COLUMN_SOURCES,
  CSV_EXPORT_COPY_COLUMN_KEYS,
} from "../constants/csv-export-templates.constant";
import type { MarketplaceKey } from "./marketplaces.interface";
import type { csvExportTemplateFormSchema } from "../schemas/csv-export-templates.schema";

export type CsvExportTemplateFormValues = z.infer<typeof csvExportTemplateFormSchema>;

export type CsvExportColumnSource = (typeof CSV_EXPORT_COLUMN_SOURCES)[number];

export type CsvExportCopyColumnKey = (typeof CSV_EXPORT_COPY_COLUMN_KEYS)[number];

export interface CsvExportTemplateColumn {
  source: CsvExportColumnSource;
  key: string;
  header: string | null;
}

export interface CsvExportTemplate {
  guid: string;
  name: string;
  gameGuid: string;
  gameKey: string;
  gameName: string;
  marketplace?: MarketplaceKey | null;
  columns: CsvExportTemplateColumn[];
}

export interface CsvExportTemplateInput {
  name: string;
  gameGuid: string;
  marketplace?: MarketplaceKey | null;
  columns: CsvExportTemplateColumn[];
}

export interface CsvExportColumnOption {
  source: CsvExportColumnSource;
  key: string;
  label: string;
  defaultHeader: string;
}
