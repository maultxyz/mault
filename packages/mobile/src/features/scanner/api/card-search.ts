import {
  appendPrintingMarksFormFields,
  IDENTIFY_IMAGE_REQUEST_TIMEOUTS_MS,
  IDENTIFY_REQUEST_TIMEOUT_MS,
  requestIdentifyWithRetries,
  RESOLVED_GAME_KEY_FORM_FIELD,
  SCAN_SCOPE_GAME_KEY_FORM_FIELD,
  SCAN_SCOPE_LANG_FORM_FIELD,
  type CardSearchResult,
  type CardTextSearchResult,
  type PlayingCard,
  type PrintingMarksPayload,
  type Result,
} from "@magic-vault/shared";
import { apiGet, apiPostForm } from "@/lib/api/client";
import type { MatchScope } from "@/lib/interfaces/scanner";

function scopeForm(embedding: number[], scope: MatchScope): FormData {
  const form = new FormData();
  if (scope.collectionGuid) form.append("collectionGuid", scope.collectionGuid);
  else if (scope.pileScope) {
    form.append(SCAN_SCOPE_GAME_KEY_FORM_FIELD, scope.pileScope.gameKey);
    form.append(SCAN_SCOPE_LANG_FORM_FIELD, scope.pileScope.lang);
  }
  if (scope.preferredSetCodes?.length) {
    form.append("preferredSetCodes", JSON.stringify(scope.preferredSetCodes));
  }
  if (scope.matchGameKeys?.length) {
    form.append("matchGameKeys", JSON.stringify(scope.matchGameKeys));
  }
  form.append("embedding", JSON.stringify(embedding));
  return form;
}

export function searchByVector(
  embedding: number[],
  scope: MatchScope,
  printingMarks: PrintingMarksPayload | null,
): Promise<CardSearchResult> {
  const form = scopeForm(embedding, scope);
  appendPrintingMarksFormFields(form, printingMarks);
  return requestIdentifyWithRetries(
    ({ timeoutMs }) =>
      apiPostForm<CardSearchResult>(
        "/api/cards/by-vector",
        form,
        timeoutMs ?? IDENTIFY_REQUEST_TIMEOUT_MS,
      ),
    { timeoutsMs: IDENTIFY_IMAGE_REQUEST_TIMEOUTS_MS },
  );
}

export function searchByText(
  embedding: number[],
  scope: MatchScope,
  imageUri: string,
  printingMarks: PrintingMarksPayload | null,
  resolvedGameKey?: string,
): Promise<CardTextSearchResult> {
  const form = scopeForm(embedding, scope);
  form.append("image", { uri: imageUri, name: "card.jpg", type: "image/jpeg" } as unknown as Blob);
  if (resolvedGameKey) form.append(RESOLVED_GAME_KEY_FORM_FIELD, resolvedGameKey);
  appendPrintingMarksFormFields(form, printingMarks);
  return requestIdentifyWithRetries(() =>
    apiPostForm<CardTextSearchResult>("/api/cards/by-text", form, IDENTIFY_REQUEST_TIMEOUT_MS),
  );
}

export async function getCardById(
  id: string,
  collectionGuid: string | null,
  lang?: string,
  gameKey?: string,
): Promise<PlayingCard | null> {
  const params = new URLSearchParams();
  if (collectionGuid) params.set("collectionGuid", collectionGuid);
  if (lang) params.set("lang", lang);
  if (gameKey) params.set("gameKey", gameKey);
  const result = await apiGet<Result<PlayingCard>>(`/api/cards/search/${id}?${params.toString()}`);
  return result.data ?? null;
}
