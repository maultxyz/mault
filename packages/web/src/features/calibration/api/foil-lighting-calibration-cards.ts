import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/api/client";
import type {
  FoilLightingCalibrationCard,
  NewFoilLightingCalibrationCard,
  Result,
} from "@magic-vault/shared";
import { queryOptions } from "@tanstack/react-query";

const cardsPath = (deviceGuid: string) =>
  `/api/devices/${deviceGuid}/foil-lighting-calibration-cards`;

const cardsPathForGame = (deviceGuid: string, gameKey: string | null) =>
  gameKey === null
    ? cardsPath(deviceGuid)
    : `${cardsPath(deviceGuid)}?gameKey=${encodeURIComponent(gameKey)}`;

async function dataOrThrow<T>(request: Promise<Result<T>>): Promise<T | undefined> {
  const result = await request;
  if (!result.success) throw new Error(result.message);
  return result.data;
}

export const foilLightingCalibrationCardsQueryOptions = (
  orgId: string | undefined,
  deviceGuid: string | undefined,
) =>
  queryOptions({
    queryKey: ["foil-lighting-calibration-cards", orgId, deviceGuid] as const,
    queryFn: async () =>
      (await dataOrThrow(
        apiGet<Result<FoilLightingCalibrationCard[]>>(cardsPath(deviceGuid!)),
      )) ?? [],
    staleTime: Infinity,
    enabled: !!orgId && !!deviceGuid,
  });

export async function saveFoilLightingCalibrationCard(
  deviceGuid: string,
  gameKey: string | null,
  card: NewFoilLightingCalibrationCard,
): Promise<FoilLightingCalibrationCard> {
  const saved = await dataOrThrow(
    apiPost<Result<FoilLightingCalibrationCard>>(
      cardsPathForGame(deviceGuid, gameKey),
      card,
    ),
  );
  if (!saved) throw new Error("The saved calibration card is missing.");
  return saved;
}

export async function saveFoilLightingCalibrationCardRemoved(
  deviceGuid: string,
  cardGuid: string,
  isRemoved: boolean,
): Promise<void> {
  await dataOrThrow(
    apiPut<Result<void>>(`${cardsPath(deviceGuid)}/${cardGuid}`, { isRemoved }),
  );
}

export async function deleteFoilLightingCalibrationCards(
  deviceGuid: string,
  gameKey: string | null,
): Promise<void> {
  await dataOrThrow(
    apiDelete<Result<void>>(cardsPathForGame(deviceGuid, gameKey)),
  );
}
