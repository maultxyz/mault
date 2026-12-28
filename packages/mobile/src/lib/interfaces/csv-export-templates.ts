import type { CsvExportTemplateFormValues, Game } from "@magic-vault/shared";
import type { Control } from "react-hook-form";

export interface CsvExportColumnsEditorProps {
  control: Control<CsvExportTemplateFormValues>;
  game: Game | undefined;
}

export interface CsvExportColumnRowProps {
  control: Control<CsvExportTemplateFormValues>;
  index: number;
  count: number;
  label: string;
  defaultHeader: string;
  isOpen: boolean;
  onToggle: () => void;
  onMove: (toIndex: number) => void;
  onRemove: () => void;
}

export interface CsvExportTemplateEditorProps {
  templateGuid: string | null;
}
