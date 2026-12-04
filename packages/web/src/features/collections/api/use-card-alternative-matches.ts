import { collectionCardDetailsQueryOptions } from "@/features/collections/api/card-details";
import type { PlayingCardWithDistance } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";

export function useCardAlternativeMatches(
  collectionGuid: string | undefined,
  scanId: string | undefined,
  alternativeMatches: PlayingCardWithDistance[] | undefined,
  alternativeMatchCount: number | undefined,
): PlayingCardWithDistance[] | undefined {
  const needsDetails =
    !alternativeMatches && !!alternativeMatchCount && !!collectionGuid && !!scanId;
  const { data } = useQuery({
    ...collectionCardDetailsQueryOptions(collectionGuid ?? "", scanId ?? ""),
    enabled: needsDetails,
  });
  return alternativeMatches ?? (needsDetails ? data?.alternativeMatches : undefined);
}
