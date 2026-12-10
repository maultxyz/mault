import { queryOptions } from "@tanstack/react-query";
import type { Game, GameCardBack, GameInput, Result } from "@magic-vault/shared";
import { apiGet, apiPostForm, apiRequest, unwrap } from "@/lib/api/client";
import type { GameCardBackUpload } from "@/lib/interfaces/admin-cards";
import { ADMIN_CARDS_QUERY_KEY, ADMIN_FAILURE_STATUSES_WITH_MESSAGE } from "@/lib/constants/admin-cards";
import { ApiResultError } from "@/lib/api/api-result-error";
import { API_RESULT_DEFAULT_MESSAGE } from "@/lib/constants/errors";

export const gameKeyAvailabilityQueryOptions = (gameKey: string, enabled: boolean) =>
  queryOptions({
    queryKey: [...ADMIN_CARDS_QUERY_KEY, "game-key-availability", gameKey] as const,
    queryFn: () =>
      unwrap(apiGet<Result<{ available: boolean }>>(`/api/games/check-key?${new URLSearchParams({ key: gameKey }).toString()}`)),
    enabled: enabled && !!gameKey,
    staleTime: 0,
  });

export function createGame(input: GameInput): Promise<Game> {
  return unwrap(
    apiRequest<Result<Game>>("/api/games", { method: "POST", body: input, acceptStatuses: ADMIN_FAILURE_STATUSES_WITH_MESSAGE }),
  );
}

export function updateGame(gameGuid: string, input: Partial<GameInput>): Promise<Game> {
  return unwrap(
    apiRequest<Result<Game>>(`/api/games/${gameGuid}`, {
      method: "PUT",
      body: input,
      acceptStatuses: ADMIN_FAILURE_STATUSES_WITH_MESSAGE,
    }),
  );
}

export async function deleteGame(gameGuid: string): Promise<void> {
  const result = await apiRequest<Result<null>>(`/api/games/${gameGuid}`, {
    method: "DELETE",
    acceptStatuses: ADMIN_FAILURE_STATUSES_WITH_MESSAGE,
  });
  if (!result.success) throw new ApiResultError(result.message ?? API_RESULT_DEFAULT_MESSAGE);
}

export const gameCardBackQueryOptions = (gameGuid: string) =>
  queryOptions({
    queryKey: [...ADMIN_CARDS_QUERY_KEY, "game-card-back", gameGuid] as const,
    queryFn: () => unwrap(apiGet<Result<GameCardBack>>(`/api/games/${gameGuid}/card-back`)),
    staleTime: Infinity,
  });

export function uploadGameCardBack(gameGuid: string, upload: GameCardBackUpload): Promise<GameCardBack> {
  const form = new FormData();
  form.append("image", { uri: upload.uri, name: upload.fileName, type: upload.mimeType } as unknown as Blob);
  return unwrap(apiPostForm<Result<GameCardBack>>(`/api/games/${gameGuid}/card-back`, form));
}

export function removeGameCardBack(gameGuid: string): Promise<GameCardBack> {
  return unwrap(
    apiRequest<Result<GameCardBack>>(`/api/games/${gameGuid}/card-back`, {
      method: "DELETE",
      acceptStatuses: ADMIN_FAILURE_STATUSES_WITH_MESSAGE,
    }),
  );
}
