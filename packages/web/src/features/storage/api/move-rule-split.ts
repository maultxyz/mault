import { apiPost } from "@/lib/api/client";
import {
  MOVE_RULE_SPLIT_PATH,
  type MoveRuleSplit,
  type MoveRuleSplitRequest,
  type Result,
} from "@magic-vault/shared";

export function splitCardsByMoveRules(
  request: MoveRuleSplitRequest,
): Promise<Result<MoveRuleSplit>> {
  return apiPost<Result<MoveRuleSplit>>(
    `/api/collections${MOVE_RULE_SPLIT_PATH}`,
    request,
  );
}
