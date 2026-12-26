import type { CardAcquisitionCost, CardCostRequest, CardPricesUpdateResult, Result } from "@magic-vault/shared";
import { apiPut, unwrap } from "@/lib/api/client";

export function setCardCost(request: CardCostRequest): Promise<CardPricesUpdateResult> {
  return unwrap(apiPut<Result<CardPricesUpdateResult>>("/api/business/cards/cost", request));
}

export function setCardAcquisitionCost(scanId: string, cost: number | null) {
  return unwrap(apiPut<Result<CardAcquisitionCost>>(`/api/business/cost/cards/${scanId}`, { cost }));
}
