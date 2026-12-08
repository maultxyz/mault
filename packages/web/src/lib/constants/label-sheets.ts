import type { FeatureFlagKey } from "@magic-vault/shared";
import type {
  LabelSheetTemplate,
  LabelSheetTemplateId,
} from "@/lib/interfaces/label-sheets";

const INCH = 25.4;

export const LABEL_SHEET_TEMPLATE_IDS = ["avery-5160", "avery-5163", "avery-5164", "thermal-40x30"] as const;

export const LETTER_PAGE = { pageWidth: 8.5 * INCH, pageHeight: 11 * INCH };

export const LABEL_SHEET_TEMPLATES: Record<LabelSheetTemplateId, LabelSheetTemplate> = {
  "avery-5160": {
    id: "avery-5160",
    ...LETTER_PAGE,
    columns: 3,
    rows: 10,
    labelWidth: 2.625 * INCH,
    labelHeight: 1 * INCH,
    marginLeft: 0.1875 * INCH,
    marginTop: 0.5 * INCH,
    horizontalPitch: 2.75 * INCH,
    verticalPitch: 1 * INCH,
    contentPadding: 2,
  },
  "avery-5163": {
    id: "avery-5163",
    ...LETTER_PAGE,
    columns: 2,
    rows: 5,
    labelWidth: 4 * INCH,
    labelHeight: 2 * INCH,
    marginLeft: 0.15625 * INCH,
    marginTop: 0.5 * INCH,
    horizontalPitch: 4.1875 * INCH,
    verticalPitch: 2 * INCH,
    contentPadding: 4,
  },
  "avery-5164": {
    id: "avery-5164",
    ...LETTER_PAGE,
    columns: 2,
    rows: 3,
    labelWidth: 4 * INCH,
    labelHeight: (10 / 3) * INCH,
    marginLeft: 0.15625 * INCH,
    marginTop: 0.5 * INCH,
    horizontalPitch: 4.1875 * INCH,
    verticalPitch: (10 / 3) * INCH,
    contentPadding: 6,
  },
  "thermal-40x30": {
    id: "thermal-40x30",
    pageWidth: 40,
    pageHeight: 30,
    columns: 1,
    rows: 1,
    labelWidth: 40,
    labelHeight: 30,
    marginLeft: 0,
    marginTop: 0,
    horizontalPitch: 40,
    verticalPitch: 30,
    contentPadding: 2,
  },
};

export const LABEL_SHEET_TEMPLATE_FEATURE_FLAGS: Partial<Record<LabelSheetTemplateId, FeatureFlagKey>> = {
  "thermal-40x30": "thermalRollLabels",
};

export const LABEL_ROLL_PREVIEW_SCALE = 2;

export const LABEL_ROLL_PREVIEW_LABELS_PER_VIEW = 24;

export const LABEL_SHEET_DEFAULT_TEMPLATE_ID: LabelSheetTemplateId = "avery-5160";

export const LABEL_PRINT_ROOT_ATTRIBUTE = "data-label-print-root";

export const LABEL_SHEET_PRINT_HIDE_APP_STYLE = `@media print { body > :not([${LABEL_PRINT_ROOT_ATTRIBUTE}]) { display: none !important; } html, body { background: white !important; margin: 0 !important; padding: 0 !important; } }`;

export const LABEL_SHEET_AVERAGE_CHARACTER_WIDTH_RATIO = 0.55;

export const LABEL_BRAND_GAP_RATIO = 0.3;

export const LABEL_BRAND_MARK_HEIGHT_RATIO = 0.8;
