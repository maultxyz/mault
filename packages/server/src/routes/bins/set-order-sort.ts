import {
  fillOrderSortLineGames,
  ORDER_SORT_CONDITIONS_MAX,
  ORDER_SORT_CSV_MAX_LENGTH,
  ORDER_SORT_FILE_NAME_MAX_LENGTH,
  ORDER_SORT_PATH_MAX_DEPTH,
  parseOrderSortCsv,
  type OrderSortConfig,
  type OrderSortList,
  type OrderSortSaveErrorCode,
} from "@magic-vault/shared";
import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { binSets } from "../../db/schema";
import { auditedQuery } from "../../lib/audit/audited-query";
import { markBinsEmptied } from "../../lib/bin-emptying";
import {
  ORDER_SORT_CONDITION_MAX_LENGTH,
  ORDER_SORT_GROUP_INDEX_MAX,
} from "../../lib/constants/order-sort";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { loadOrderSortSetGameKeys } from "../../lib/order-sort-games";
import { orgHasFeature } from "../../lib/plan-config";
import {
  isPlatformStaff,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { loadSets } from "./shared";

function errorResult(errorCode: OrderSortSaveErrorCode) {
  return { success: false as const, errorCode, message: errorCode };
}

function isOrderSortPath(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.length <= ORDER_SORT_PATH_MAX_DEPTH &&
    value.every(
      (index) =>
        Number.isInteger(index) && index >= 0 && index <= ORDER_SORT_GROUP_INDEX_MAX,
    )
  );
}

function isConditionList(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= ORDER_SORT_CONDITIONS_MAX &&
    value.every(
      (condition) =>
        typeof condition === "string" && condition.length <= ORDER_SORT_CONDITION_MAX_LENGTH,
    )
  );
}

function sameList<T>(a: T[], b: T[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

export const setOrderSortRoute = new Hono<AppEnv>().put(
  "/:guid/order-sort",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    if (
      !isFeatureEnabled("orderSort", {
        orgId,
        isStaff: await isPlatformStaff(c.get("userId")),
      })
    ) {
      return c.json(errorResult("disabled"));
    }
    const body = await c.req.json<{ [K in keyof OrderSortConfig]?: unknown }>();
    if (
      typeof body.isOrderSortMode !== "boolean" ||
      (body.orderSortPath !== undefined && !isOrderSortPath(body.orderSortPath)) ||
      (body.orderSortConditions !== undefined && !isConditionList(body.orderSortConditions)) ||
      (body.csv !== undefined && typeof body.csv !== "string") ||
      (body.fileName !== undefined && typeof body.fileName !== "string")
    ) {
      return c.json(errorResult("invalidRequest"), 400);
    }
    if (typeof body.csv === "string" && body.csv.length > ORDER_SORT_CSV_MAX_LENGTH) {
      return c.json(errorResult("tooLarge"));
    }
    const parsed = typeof body.csv === "string" ? parseOrderSortCsv(body.csv) : null;
    if (parsed && !parsed.success) return c.json(errorResult(parsed.error));
    const isOrderSortMode = body.isOrderSortMode;
    const requestedPath = body.orderSortPath as number[] | undefined;
    const requestedConditions = body.orderSortConditions as string[] | undefined;
    const setGameKeys = parsed?.success
      ? await loadOrderSortSetGameKeys(parsed.lines.map((line) => line.setName))
      : null;
    const importedList: OrderSortList | null = parsed?.success
      ? {
          fileName:
            typeof body.fileName === "string"
              ? body.fileName.trim().slice(0, ORDER_SORT_FILE_NAME_MAX_LENGTH)
              : "",
          importedAt: new Date().toISOString(),
          lines: fillOrderSortLineGames(
            parsed.lines,
            (setName) => setGameKeys?.get(setName) ?? null,
          ),
        }
      : null;

    const result = await auditedQuery(c, async (tx, audit) => {
      const target = await tx.query.binSets.findFirst({
        where: (t, { eq, and }) =>
          and(eq(t.guid, guid), eq(t.orgId, orgId), eq(t.isDeleted, false)),
        columns: {
          id: true,
          isOrderSortMode: true,
          orderSort: true,
          orderSortConditions: true,
          orderSortPath: true,
        },
        with: {
          bins: {
            where: (bin, { eq }) => eq(bin.isDeleted, false),
            columns: { binNumber: true },
          },
        },
      });
      if (!target) return errorResult("notFound");
      if (
        isOrderSortMode &&
        !target.isOrderSortMode &&
        !(await orgHasFeature(tx, orgId, "orderSort"))
      ) {
        return errorResult("upgradeRequired");
      }

      const orderSort = importedList ?? target.orderSort;
      const availableConditions = new Set(orderSort?.lines.map((line) => line.condition) ?? []);
      const orderSortConditions = (requestedConditions ?? target.orderSortConditions).filter(
        (condition) => availableConditions.has(condition),
      );
      const orderSortPath =
        importedList || requestedConditions !== undefined
          ? (requestedPath ?? [])
          : (requestedPath ?? target.orderSortPath);
      const startsStep =
        isOrderSortMode &&
        (!target.isOrderSortMode ||
          importedList !== null ||
          !sameList(orderSortConditions, target.orderSortConditions) ||
          !sameList(orderSortPath, target.orderSortPath));
      if (startsStep) {
        await markBinsEmptied(
          tx,
          audit,
          orgId,
          target.bins.map((bin) => bin.binNumber),
        );
      }

      await tx
        .update(binSets)
        .set({
          isOrderSortMode,
          orderSort,
          orderSortConditions,
          orderSortPath,
          ...(startsStep ? { orderSortStepStartedAt: new Date() } : {}),
          updatedAt: new Date(),
        })
        .where(eq(binSets.id, target.id));
      return loadSets(tx, orgId);
    });
    return c.json(result);
  },
);
