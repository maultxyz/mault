import { billingQueryOptions } from "@/features/billing/api/billing";
import { useOrg } from "@/features/companies/api/use-organization";
import { DEFAULT_SHOWS_MATCH_CONFIDENCE } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";

export function useShowsMatchConfidence(): boolean {
  const { activeOrg } = useOrg();
  const { data: showsMatchConfidence } = useQuery({
    ...billingQueryOptions(activeOrg?.id),
    select: (billing) => billing?.showsMatchConfidence ?? DEFAULT_SHOWS_MATCH_CONFIDENCE,
  });
  return showsMatchConfidence ?? DEFAULT_SHOWS_MATCH_CONFIDENCE;
}
