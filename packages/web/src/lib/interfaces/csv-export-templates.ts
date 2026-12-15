import type {
  CsvExportColumnSource,
  CsvExportTemplate,
  CsvExportTemplateFormValues,
  ExportAdapter,
  Game,
} from "@magic-vault/shared";
import type { Control, UseFormRegister } from "react-hook-form";

export interface CsvExportTemplateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  template: CsvExportTemplate | null;
  games: Game[];
}

export interface CsvExportColumnOption {
  source: CsvExportColumnSource;
  key: string;
  label: string;
  defaultHeader: string;
}

export interface CsvExportColumnEditorProps {
  control: Control<CsvExportTemplateFormValues>;
  register: UseFormRegister<CsvExportTemplateFormValues>;
  game: Game | undefined;
}

export interface CsvExportTemplateRowProps {
  template: CsvExportTemplate;
  game: Game | undefined;
  onEdit: (template: CsvExportTemplate) => void;
  onDelete: (template: CsvExportTemplate) => void;
}

export interface ExportFormatMenuItemsProps {
  adapters: ExportAdapter[];
  onSelect: (adapter: ExportAdapter) => void;
}
