import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/api/client";
import type {
  FoilGlintCalibrationCard,
  NewFoilGlintCalibrationCard,
  Result,
} from "@magic-vault/shared";
import { queryOptions } from "@tanstack/react-query";

const cardsPath = (deviceGuid: string) =>
  `/api/devices/${deviceGuid}/foil-glint-calibration-cards`;

async function dataOrThrow<T>(request: Promise<Result<T>>): Promise<T | undefined> {
  const result = await request;
  if (!result.success) throw new Error(result.message);
  return result.data;
}

export const foilGlintCalibrationCardsQueryOptions = (
  orgId: string | undefined,
  deviceGuid: string | undefined,
) =>
  queryOptions({
    queryKey: ["foil-glint-calibration-cards", orgId, deviceGuid] as const,
    queryFn: async () =>
      (await dataOrThrow(
        apiGet<Result<FoilGlintCalibrationCard[]>>(cardsPath(deviceGuid!)),
      )) ?? [],
    staleTime: Infinity,
    enabled: !!orgId && !!deviceGuid,
  });

export async function saveFoilGlintCalibrationCard(
  deviceGuid: string,
  card: NewFoilGlintCalibrationCard,
): Promise<FoilGlintCalibrationCard> {
  const saved = await dataOrThrow(
    apiPost<Result<FoilGlintCalibrationCard>>(cardsPath(deviceGuid), card),
  );
  if (!saved) throw new Error("The saved calibration card is missing.");
  return saved;
}

export async function saveFoilGlintCalibrationCardRemoved(
  deviceGuid: string,
  cardGuid: string,
  isRemoved: boolean,
): Promise<void> {
  await dataOrThrow(
    apiPut<Result<void>>(`${cardsPath(deviceGuid)}/${cardGuid}`, { isRemoved }),
  );
}

export async function deleteFoilGlintCalibrationCards(
  deviceGuid: string,
): Promise<void> {
  await dataOrThrow(apiDelete<Result<void>>(cardsPath(deviceGuid)));
}
