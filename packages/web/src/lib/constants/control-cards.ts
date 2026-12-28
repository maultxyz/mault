export const CONTROL_CARDS_PATH = "/app/control-cards";

export const CONTROL_CARDS_BACK_PATH = "/app";

export const CONTROL_CARDS_COLLECTION_PARAM = "collection";

export const CONTROL_CARDS_PRESET_PARAM = "preset";

export function controlCardsPath(prefill: {
  collectionGuid?: string;
  presetGuid?: string;
}): string {
  const params = new URLSearchParams();
  if (prefill.collectionGuid) {
    params.set(CONTROL_CARDS_COLLECTION_PARAM, prefill.collectionGuid);
  }
  if (prefill.presetGuid)
    params.set(CONTROL_CARDS_PRESET_PARAM, prefill.presetGuid);
  const query = params.toString();
  return query ? `${CONTROL_CARDS_PATH}?${query}` : CONTROL_CARDS_PATH;
}

export const CONTROL_CARD_PRINT_PAGE_STYLE =
  "@page { size: letter; margin: 0; } @media print { #root { display: none !important; } body { background: white !important; margin: 0 !important; } }";

export const CONTROL_CARD_OUTPUT_MIME_TYPE = "image/jpeg";

export const CONTROL_CARD_OUTPUT_QUALITY = 0.92;
