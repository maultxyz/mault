import type { BinRuleGroup } from "@magic-vault/shared";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import type { Transaction } from "../db";
import { games } from "../db/schema";
import {
  RULE_GROUP_MAX_CONDITIONS,
  RULE_GROUP_MAX_DEPTH,
  RULE_GROUP_MAX_SERIALIZED_LENGTH,
} from "./constants/rule-groups";

const conditionSchema = z.object({
  id: z.string(),
  field: z.string(),
  operator: z.string(),
  value: z.union([z.string(), z.number(), z.array(z.string())]),
});

const ruleGroupShapeSchema: z.ZodType<BinRuleGroup> = z.lazy(() =>
  z.object({
    id: z.string(),
    combinator: z.enum(["and", "or"]),
    conditions: z.array(z.union([ruleGroupShapeSchema, conditionSchema])),
  }),
) as z.ZodType<BinRuleGroup>;

function isRuleGroupLike(value: unknown): value is { conditions: unknown[] } {
  return (
    typeof value === "object" &&
    value !== null &&
    Array.isArray((value as { conditions?: unknown }).conditions)
  );
}

export function isRuleGroupWithinLimits(value: unknown): boolean {
  if (!isRuleGroupLike(value)) return false;
  const groupsToVisit: { group: { conditions: unknown[] }; depth: number }[] = [
    { group: value, depth: 1 },
  ];
  let conditionCount = 0;
  while (groupsToVisit.length > 0) {
    const { group, depth } = groupsToVisit.pop()!;
    if (depth > RULE_GROUP_MAX_DEPTH) return false;
    conditionCount += group.conditions.length;
    if (conditionCount > RULE_GROUP_MAX_CONDITIONS) return false;
    for (const condition of group.conditions) {
      if (isRuleGroupLike(condition)) {
        groupsToVisit.push({ group: condition, depth: depth + 1 });
      }
    }
  }
  return JSON.stringify(value).length <= RULE_GROUP_MAX_SERIALIZED_LENGTH;
}

export const ruleGroupSchema = z
  .unknown()
  .refine(isRuleGroupWithinLimits)
  .pipe(ruleGroupShapeSchema) as unknown as z.ZodType<BinRuleGroup>;

export async function findGameId(
  tx: Transaction,
  gameGuid: string,
): Promise<number | null> {
  const game = await tx.query.games.findFirst({
    where: and(eq(games.guid, gameGuid), eq(games.isDeleted, false)),
    columns: { id: true },
  });
  return game?.id ?? null;
}
