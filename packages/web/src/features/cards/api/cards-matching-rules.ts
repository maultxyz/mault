import { apiPost } from "@/lib/api/client";
import {
  CARDS_MATCHING_RULES_PATH,
  type CardsMatchingRules,
  type CardsMatchingRulesRequest,
  type Result,
} from "@magic-vault/shared";

export async function findCardsMatchingRules(request: CardsMatchingRulesRequest): Promise<string[]> {
  const result = await apiPost<Result<CardsMatchingRules>>(
    `/api/collections${CARDS_MATCHING_RULES_PATH}`,
    request,
  );
  if (!result.success || !result.data) throw new Error(result.message);
  return result.data.scanIds;
}
