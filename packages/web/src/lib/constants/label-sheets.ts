export const LABEL_ROLL_PREVIEW_SCALE = 2;

export const LABEL_ROLL_PREVIEW_LABELS_PER_VIEW = 24;

export const LABEL_PRINT_ROOT_ATTRIBUTE = "data-label-print-root";

export const LABEL_SHEET_PRINT_HIDE_APP_STYLE = `@media print { body > :not([${LABEL_PRINT_ROOT_ATTRIBUTE}]) { display: none !important; } html, body { background: white !important; margin: 0 !important; padding: 0 !important; } }`;
