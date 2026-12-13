import {
  CARD_RESERVATIONS_CHANGED_EVENT,
  FULFILMENT_ORDER_LIST_FILTERS,
  FULFILMENT_ORDER_READY_FILTER,
  type OrderFulfilResult,
  buildOrderSortPresetBins,
  computeBinCount,
  hasEveryOrderBin,
  ORDER_NAME_MAX_LENGTH,
  ORDER_SOURCES,
  orderBinsError,
  orderSortRefsOf,
  orderSortPresetGameKeys,
  pickOrderGroups,
  SET_NAME_MAX_LENGTH,
  type OrderBinsInput,
  type OrderSortPreset,
  type OrderSortPresetResult,
  type FulfilmentOrder,
  type FulfilmentOrderDetail,
  type PagedList,
  type FulfilmentOrderCreated,
  type FulfilmentOrderInput,
  type FulfilmentOrderUpdateInput,
  type OrderFulfilInput,
  type OrderSource,
  ORDER_BULK_ACTION_MAX,
  ORDER_BULK_ACTIONS,
  type OrderBulkActionInput,
  type OrderBulkActionResult,
  type OrderLineSubstitute,
  type OrderLineSubstituteInput,
  ORDERS_CHANGED_EVENT,
  type OrderPickedInput,
  FULFILMENT_ORDER_ASSIGNED_TO_ME,
  FULFILMENT_ORDER_ASSIGNEE_PARAM,
  type BusinessAccess,
  type OrderAssigneeInput,
  type OrderBulkAssigneeInput,
  type PickAssignee,
  isSalesChannel,
  marketplaceByKey,
  salesChannelForOrderSource,
} from "@magic-vault/shared";
import { and, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import {
  containsLikePattern,
  parseBusinessListSearch,
  parseBusinessListStatus,
} from "../../lib/business-list-search";
import { loadCardSellPrices } from "../../lib/card-pricing";
import { uuidArraySql } from "../../lib/sql-arrays";
import { Hono } from "hono";
import type { Transaction } from "../../db";
import type { AuditRecorder } from "../../lib/interfaces/audit";
import {
  bins,
  binSets,
  cardSales,
  fulfilmentOrders,
  games,
} from "../../db/schema";
import { logActivity } from "../../lib/activity-log";
import {
  markReservedCardsReadyForPickup,
  reservationHeldScanIds,
  reservationRequestGuidsOfPick,
  scanIdsOfReservationPick,
  unlinkCardReservationPick,
} from "../../lib/card-reservations";
import { UUID_PATTERN } from "../../lib/constants/validation";
import type { SoldCardRow } from "../../lib/interfaces/business";
import {
  allocateOrderLines,
  carryOverOrderAllocations,
  isOrderLineSubstituteAvailable,
  isOrderReadyToComplete,
  loadOrderLineSubstitutes,
  loadPullSheet,
  normalizeOrderLines,
  orderCreatorName,
  orderLinesWithPicks,
  summarizeOrder,
  toOrderBins,
  toOrderLines,
} from "../../lib/orders";
import {
  loadOrderLineProductNames,
  withOrderLineNames,
} from "../../lib/order-line-products";
import { deactivatePresetWorkflows } from "../../lib/preset-workflows";
import { binSetCreationLimitMessage } from "../../lib/bin-set-limits";
import {
  activeBinSetWhere,
  binInsertValues,
  binSetNameTaken,
  emptyRules,
  getModuleCount,
  normalizeOverflowBins,
} from "../bins/shared";
import { parsePageParams, resolvePageWindow } from "../../lib/paging";
import { loadOrgPricing } from "../../lib/price-source";
import { deleteScanImages } from "../../lib/scan-images";
import { emitToOrg, emitToSession } from "../../lib/session-stream";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import {
  businessQuery,
  cleanText,
  notFound,
  pricingCurrency,
  readJson,
} from "./shared";
import {
  BUSINESS_FORBIDDEN_RESULT,
  BUSINESS_UPGRADE_REQUIRED_RESULT,
  PICK_NOT_FOUND_MESSAGE,
} from "../../lib/constants/business";
import {
  claimPicksForPicking,
  isPickAssignmentEnabled,
  loadPickAssignees,
  pickAssigneeChangeFailure,
  pickAssignmentFailure,
  setPickAssignee,
  withPickAssignee,
} from "../../lib/pick-assignment";
import { isSalesChannelsEnabled, withSalesChannel } from "../../lib/sales-channels";
import { isMarketplaceSyncEnabled } from "../../lib/marketplace-sync/feature";
import { importedMarketplaceOrderRefs } from "../../lib/marketplace-sync/order-refs";
import { recordMarketplaceActivity } from "../../lib/marketplace-sync/org-marketplaces";
import { setAsideHeldListedCopies } from "../../lib/marketplace-sync/stock-sync";

async function findOrder(tx: Transaction, orgId: string, guid: string) {
  if (!UUID_PATTERN.test(guid)) return null;
  const row = await tx.query.fulfilmentOrders.findFirst({
    where: and(
      eq(fulfilmentOrders.guid, guid),
      eq(fulfilmentOrders.orgId, orgId),
      eq(fulfilmentOrders.isDeleted, false),
    ),
  });
  return row ?? null;
}

type OrderRow = NonNullable<Awaited<ReturnType<typeof findOrder>>>;

function managePickFailure(
  row: OrderRow,
  userId: string,
  access: BusinessAccess,
  assignmentEnabled: boolean,
): string | null {
  return assignmentEnabled ? pickAssignmentFailure(row, userId, "manage", access) : null;
}

const PICK_CLOSED_MESSAGE = "This pick is closed.";
const PICK_LINE_NOT_FOUND_MESSAGE = "This card isn't on the pick anymore.";
const PICK_SUBSTITUTE_UNAVAILABLE_MESSAGE = "That copy is no longer available.";
const PICK_LINE_FULL_MESSAGE = "This line already has every copy it needs.";
const PICK_DELETE_OPEN_MESSAGE = "Complete or cancel the pick before deleting it.";

function validScanIds(value: unknown): Set<string> {
  return new Set(
    Array.isArray(value)
      ? value.filter(
          (id): id is string => typeof id === "string" && UUID_PATTERN.test(id),
        )
      : [],
  );
}

async function findOrderForUpdate(tx: Transaction, orgId: string, guid: string) {
  if (!UUID_PATTERN.test(guid)) return null;
  await tx.execute(sql`
    SELECT 1 FROM fulfilment_orders
    WHERE guid = ${guid} AND org_id = ${orgId} AND is_deleted = false
    FOR UPDATE
  `);
  return findOrder(tx, orgId, guid);
}

async function allocateOrderRow(
  tx: Transaction,
  orgId: string,
  row: OrderRow,
): Promise<string | null> {
  if (row.status !== "open") return PICK_CLOSED_MESSAGE;
  const lines = await allocateOrderLines(tx, orgId, row.id, toOrderLines(row.lines));
  const updated = await tx
    .update(fulfilmentOrders)
    .set({ lines, updatedAt: new Date() })
    .where(and(eq(fulfilmentOrders.id, row.id), eq(fulfilmentOrders.status, "open")))
    .returning({ id: fulfilmentOrders.id });
  return updated.length === 0 ? PICK_CLOSED_MESSAGE : null;
}

async function cancelOrderRow(
  tx: Transaction,
  audit: AuditRecorder,
  orgId: string,
  userId: string,
  row: OrderRow,
): Promise<string | null> {
  if (row.status !== "open") return PICK_CLOSED_MESSAGE;
  const now = new Date();
  const cancelled = await tx
    .update(fulfilmentOrders)
    .set({ status: "cancelled", closedAt: now, closedByUserId: userId, updatedAt: now })
    .where(and(eq(fulfilmentOrders.id, row.id), eq(fulfilmentOrders.status, "open")))
    .returning({ id: fulfilmentOrders.id });
  if (cancelled.length === 0) return PICK_CLOSED_MESSAGE;
  await unlinkCardReservationPick(tx, orgId, row.id);
  await logActivity(audit, {
    action: "order.cancelled",
    summary: row.name,
    details: { orderGuid: row.guid },
  });
  return null;
}

async function deleteOrderRow(tx: Transaction, row: OrderRow): Promise<string | null> {
  if (row.status === "open") return PICK_DELETE_OPEN_MESSAGE;
  await tx
    .update(fulfilmentOrders)
    .set({ isDeleted: true, updatedAt: new Date() })
    .where(eq(fulfilmentOrders.id, row.id));
  return null;
}

export const ordersRoute = new Hono<AppEnv>()
  .use("/orders/*", async (c, next) => {
    await next();
    const orgId = c.get("orgId");
    if (c.req.method !== "GET" && c.res.status === 200 && orgId) {
      emitToOrg(orgId, ORDERS_CHANGED_EVENT, {});
      emitToOrg(orgId, CARD_RESERVATIONS_CHANGED_EVENT, { createdReservation: null });
    }
  })
  .get("/orders", requireAuth, requireOrg, async (c) => {
    const assignmentEnabled = await isPickAssignmentEnabled(c);
    const salesChannelsEnabled = await isSalesChannelsEnabled(c);
    const onlyAssignedToMe =
      assignmentEnabled &&
      c.req.query(FULFILMENT_ORDER_ASSIGNEE_PARAM) === FULFILMENT_ORDER_ASSIGNED_TO_ME;
    const params = parsePageParams(c);
    const search = parseBusinessListSearch(c);
    const listFilter = parseBusinessListStatus(c, FULFILMENT_ORDER_LIST_FILTERS);
    const onlyReadyToComplete = listFilter === FULFILMENT_ORDER_READY_FILTER;
    const status = onlyReadyToComplete ? "open" : listFilter;
    return businessQuery(c, async (tx, access, audit) => {
      const pattern = search ? containsLikePattern(search) : null;
      const scope = and(
        eq(fulfilmentOrders.orgId, c.get("orgId")),
        eq(fulfilmentOrders.isDeleted, false),
        status ? eq(fulfilmentOrders.status, status) : undefined,
        onlyAssignedToMe ? eq(fulfilmentOrders.assignedToUserId, c.get("userId")) : undefined,
        pattern
          ? or(
              ilike(fulfilmentOrders.name, pattern),
              sql`EXISTS (
                SELECT 1 FROM jsonb_array_elements(${fulfilmentOrders.lines}) AS order_line
                WHERE order_line ->> 'name' ILIKE ${pattern}
                  OR order_line ->> 'orderRef' ILIKE ${pattern}
              )`,
            )
          : undefined,
      );
      const ordered = await tx
        .select({ guid: fulfilmentOrders.guid, lines: fulfilmentOrders.lines })
        .from(fulfilmentOrders)
        .where(scope)
        .orderBy(desc(fulfilmentOrders.createdAt), desc(fulfilmentOrders.id));
      const window = resolvePageWindow(
        params,
        (onlyReadyToComplete
          ? ordered.filter((row) => isOrderReadyToComplete(toOrderLines(row.lines)))
          : ordered
        ).map((row) => row.guid),
      );
      const rows = window.guids.length
        ? await tx
            .select()
            .from(fulfilmentOrders)
            .where(and(scope, inArray(fulfilmentOrders.guid, window.guids)))
        : [];
      rows.sort(
        (a, b) => window.guids.indexOf(a.guid!) - window.guids.indexOf(b.guid!),
      );
      const items = await Promise.all(
        rows.map(async (row) => {
          const summary = summarizeOrder(
            row,
            toOrderLines(row.lines),
            await orderCreatorName(row.createdByUserId),
            access.canViewCosts,
          );
          const withChannel = salesChannelsEnabled ? withSalesChannel(summary, row.salesChannel) : summary;
          return assignmentEnabled ? withPickAssignee(withChannel, row.assignedToUserId) : withChannel;
        }),
      );
      const data: PagedList<FulfilmentOrder> = {
        items,
        total: window.total,
        page: window.page,
        pageSize: window.pageSize,
      };
      return { success: true, data };
    });
  })
  .post("/orders", requireAuth, requireOrg, async (c) => {
    const body = await readJson<FulfilmentOrderInput>(c);
    const name = cleanText(body.name, ORDER_NAME_MAX_LENGTH);
    const lines = normalizeOrderLines(body.lines);
    const source: OrderSource = ORDER_SOURCES.includes(
      body.source as OrderSource,
    )
      ? (body.source as OrderSource)
      : "generic";
    const choseSalesChannel = (await isSalesChannelsEnabled(c)) && isSalesChannel(body.salesChannel);
    const salesChannel = choseSalesChannel ? body.salesChannel! : salesChannelForOrderSource(source);
    const salesMarketplace = choseSalesChannel && (await isMarketplaceSyncEnabled(c)) ? marketplaceByKey(salesChannel)?.key ?? null : null;
    if (!name || !lines) {
      return c.json({ success: false, message: "Invalid pick." }, 400);
    }
    const productNames = await loadOrderLineProductNames(lines);
    return businessQuery(c, async (tx, access, audit) => {
      if (access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      if (!access.canFulfilOrders) return BUSINESS_FORBIDDEN_RESULT;
      const orgId = c.get("orgId");
      const importedOrderRefs = salesMarketplace
        ? await importedMarketplaceOrderRefs(tx, orgId, salesMarketplace, lines)
        : new Set<string>();
      const newLines = lines.filter((line) => !line.orderRef || !importedOrderRefs.has(line.orderRef));
      const skippedImportedOrderCount = importedOrderRefs.size;
      if (newLines.length === 0) {
        const data: FulfilmentOrderCreated = { guid: null, skippedImportedOrderCount };
        return { success: true, data };
      }
      const allocated = withOrderLineNames(
        await allocateOrderLines(tx, orgId, null, newLines),
        productNames,
      );
      const [created] = await tx
        .insert(fulfilmentOrders)
        .values({
          orgId,
          name,
          source,
          salesChannel,
          lines: allocated,
          createdByUserId: c.get("userId"),
        })
        .returning({ guid: fulfilmentOrders.guid });
      await logActivity(audit, {
        action: "order.created",
        summary: name,
        details: {
          orderGuid: created.guid,
          lines: newLines.length,
          quantity: newLines.reduce((sum, line) => sum + line.quantity, 0),
        },
      });
      if (salesMarketplace) await recordMarketplaceActivity(tx, orgId, salesMarketplace, "orderImport", null);
      const data: FulfilmentOrderCreated = salesMarketplace
        ? { guid: created.guid, skippedImportedOrderCount }
        : { guid: created.guid };
      return { success: true, data };
    });
  })
  .get("/pick-assignees", requireAuth, requireOrg, async (c) => {
    if (!(await isPickAssignmentEnabled(c))) return c.json(notFound(PICK_NOT_FOUND_MESSAGE));
    const assignees = await loadPickAssignees(c.get("orgId"));
    return businessQuery(c, async (_tx, access) => {
      if (!access.canManageSettings) return BUSINESS_FORBIDDEN_RESULT;
      const data: PickAssignee[] = assignees;
      return { success: true, data };
    });
  })
  .get("/orders/:guid", requireAuth, requireOrg, async (c) => {
    const assignmentEnabled = await isPickAssignmentEnabled(c);
    const salesChannelsEnabled = await isSalesChannelsEnabled(c);
    return businessQuery(c, async (tx, access, audit) => {
      const orgId = c.get("orgId");
      const row = await findOrder(tx, orgId, c.req.param("guid"));
      if (!row) return notFound(PICK_NOT_FOUND_MESSAGE);
      const lines = toOrderLines(row.lines);
      const pullSheet =
        row.status === "open" ? await loadPullSheet(tx, orgId, lines) : [];
      const live = new Set(pullSheet.map((entry) => entry.scanId));
      const visibleLines =
        row.status === "open"
          ? lines.map((line) => ({
              ...line,
              allocations: line.allocations.filter((id) => live.has(id)),
              picked: line.picked.filter((id) => live.has(id)),
            }))
          : lines;
      const summary = summarizeOrder(
        row,
        visibleLines,
        await orderCreatorName(row.createdByUserId),
        access.canViewCosts,
      );
      const withChannel = salesChannelsEnabled ? withSalesChannel(summary, row.salesChannel) : summary;
      const data: FulfilmentOrderDetail = {
        ...(assignmentEnabled ? await withPickAssignee(withChannel, row.assignedToUserId) : withChannel),
        lines: access.canViewCosts
          ? visibleLines
          : visibleLines.map((line) => ({ ...line, unitPrice: null })),
        pullSheet,
        reservationHeldScanIds: await reservationHeldScanIds(
          tx,
          orgId,
          pullSheet.map((entry) => entry.scanId),
        ),
        reservationRequestGuids:
          row.status === "open" ? await reservationRequestGuidsOfPick(tx, orgId, row.id) : [],
        orderBins: toOrderBins(row.orderBins, lines),
        binCount: computeBinCount(await getModuleCount(tx, orgId)),
      };
      return { success: true, data };
    });
  })
  .put("/orders/:guid/assignee", requireAuth, requireOrg, async (c) => {
    if (!(await isPickAssignmentEnabled(c))) return c.json(notFound(PICK_NOT_FOUND_MESSAGE));
    const body = await readJson<OrderAssigneeInput>(c);
    if (body.userId !== null && typeof body.userId !== "string") {
      return c.json({ success: false, message: "Invalid assignee." }, 400);
    }
    const userId = c.get("userId");
    const assignedToUserId = body.userId;
    const assignees = assignedToUserId ? await loadPickAssignees(c.get("orgId")) : [];
    return businessQuery(c, async (tx, access, audit) => {
      if (access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      if (!access.canFulfilOrders) return BUSINESS_FORBIDDEN_RESULT;
      const row = await findOrderForUpdate(tx, c.get("orgId"), c.req.param("guid"));
      if (!row) return notFound(PICK_NOT_FOUND_MESSAGE);
      if (row.status !== "open") return { success: false, message: PICK_CLOSED_MESSAGE };
      const failure = pickAssigneeChangeFailure(row, userId, assignedToUserId, access, assignees);
      if (failure) return { success: false, message: failure };
      if (row.assignedToUserId !== assignedToUserId) {
        await setPickAssignee(tx, audit, row, assignedToUserId);
      }
      return { success: true, data: null };
    });
  })
  .put("/orders/:guid", requireAuth, requireOrg, async (c) => {
    const body = await readJson<FulfilmentOrderUpdateInput>(c);
    const name = cleanText(body.name, ORDER_NAME_MAX_LENGTH);
    const releasedScanIds = new Set(
      (Array.isArray(body.releasedScanIds) ? body.releasedScanIds : []).filter(
        (id): id is string => typeof id === "string" && UUID_PATTERN.test(id),
      ),
    );
    const lines = normalizeOrderLines(body.lines);
    if (!name || !lines) {
      return c.json({ success: false, message: "Invalid pick." }, 400);
    }
    const productNames = await loadOrderLineProductNames(lines);
    const assignmentEnabled = await isPickAssignmentEnabled(c);
    const changesSalesChannel =
      body.salesChannel !== undefined &&
      (body.salesChannel === null || isSalesChannel(body.salesChannel)) &&
      (await isSalesChannelsEnabled(c));
    return businessQuery(c, async (tx, access, audit) => {
      if (access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      if (!access.canFulfilOrders) return BUSINESS_FORBIDDEN_RESULT;
      const orgId = c.get("orgId");
      const row = await findOrderForUpdate(tx, orgId, c.req.param("guid"));
      if (!row) return notFound(PICK_NOT_FOUND_MESSAGE);
      if (row.status !== "open") {
        return { success: false, message: "This pick is closed." };
      }
      const assignmentFailure = managePickFailure(row, c.get("userId"), access, assignmentEnabled);
      if (assignmentFailure) return { success: false, message: assignmentFailure };
      const allocated = withOrderLineNames(
        await allocateOrderLines(
          tx,
          orgId,
          row.id,
          carryOverOrderAllocations(lines, toOrderLines(row.lines), {
            keepPreviousUnitPrices: !access.canViewCosts,
          }),
          releasedScanIds,
        ),
        productNames,
      );
      await tx
        .update(fulfilmentOrders)
        .set({
          name,
          ...(changesSalesChannel ? { salesChannel: body.salesChannel ?? null } : {}),
          lines: allocated,
          orderBins: toOrderBins(row.orderBins, allocated),
          updatedAt: new Date(),
        })
        .where(eq(fulfilmentOrders.id, row.id));
      await logActivity(audit, {
        action: "order.updated",
        summary: name,
        details: {
          orderGuid: row.guid,
          lines: lines.length,
          quantity: lines.reduce((sum, line) => sum + line.quantity, 0),
        },
      });
      return { success: true, data: null };
    });
  })
  .post("/orders/:guid/allocate", requireAuth, requireOrg, async (c) => {
    const assignmentEnabled = await isPickAssignmentEnabled(c);
    return businessQuery(c, async (tx, access, audit) => {
      if (!access.canFulfilOrders) return BUSINESS_FORBIDDEN_RESULT;
      const orgId = c.get("orgId");
      const row = await findOrderForUpdate(tx, orgId, c.req.param("guid"));
      if (!row) return notFound(PICK_NOT_FOUND_MESSAGE);
      const failure =
        managePickFailure(row, c.get("userId"), access, assignmentEnabled) ??
        (await allocateOrderRow(tx, orgId, row));
      return failure ? { success: false, message: failure } : { success: true, data: null };
    });
  })
  .post("/orders/:guid/fulfil", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const body = await readJson<OrderFulfilInput>(c);
    const requested = validScanIds(body.scanIds);
    if (requested.size === 0) {
      return c.json({ success: false, message: "Pick at least one card." }, 400);
    }
    const removedByCollection = new Map<string, string[]>();
    const imageKeys: (string | null)[] = [];
    let committed = false;
    const assignmentEnabled = await isPickAssignmentEnabled(c);
    const response = await businessQuery(c, async (tx, access, audit) => {
      if (!access.canFulfilOrders) return BUSINESS_FORBIDDEN_RESULT;
      const row = await findOrderForUpdate(tx, orgId, c.req.param("guid"));
      if (!row) return notFound(PICK_NOT_FOUND_MESSAGE);
      if (row.status !== "open") {
        return { success: false, message: "This pick is closed." };
      }
      const assignmentFailure = assignmentEnabled
        ? await claimPicksForPicking(tx, audit, [row], c.get("userId"))
        : null;
      if (assignmentFailure) return { success: false, message: assignmentFailure };
      const lines = toOrderLines(row.lines).map((line) => ({
        ...line,
        picked: line.allocations.filter((id) => requested.has(id)),
      }));
      const lineOf = new Map<string, number>();
      lines.forEach((line, index) => {
        for (const id of line.picked) lineOf.set(id, index);
      });
      if (lineOf.size === 0) {
        return {
          success: false,
          message: "None of the picked cards belong to this pick.",
        };
      }
      const currency = pricingCurrency(await loadOrgPricing(tx, orgId));
      const now = new Date();
      const readyForPickupScanIds = await markReservedCardsReadyForPickup(
        tx,
        orgId,
        [...lineOf.keys()],
        now,
      );
      const reservationPickScanIds = await scanIdsOfReservationPick(tx, orgId, row.id);
      const ids = [...lineOf.keys()].filter(
        (id) => !readyForPickupScanIds.has(id) && !reservationPickScanIds.has(id),
      );
      const sellPriceByScanId = await loadCardSellPrices(tx, orgId, ids);
      if (ids.length > 0) await setAsideHeldListedCopies(tx, audit, orgId);
      const sold = ids.length
        ? ((
            await tx.execute(sql`
              DELETE FROM collection_cards cc
              USING collections col
              WHERE col.id = cc.collection_id
                AND cc.org_id = ${orgId}
                AND cc.guid = ANY(${uuidArraySql(ids)})
              RETURNING cc.guid::text AS scan_id, cc.card_id,
                (SELECT g.key FROM games g WHERE g.id = col.game_id) AS game_key,
                coalesce(cc.card_lang, col.lang) AS lang,
                cc.card_name AS name,
                cc.card_set AS set_code,
                cc.card_collector_number AS collector_number,
                cc.is_foil, cc.condition, cc.acquisition_cost, cc.intake_lot_id,
                cc.acquisition_currency, cc.captured_image_key AS image_key,
                cc.captured_back_image_key AS back_image_key,
                col.guid::text AS collection_guid, col.name AS collection_name
            `)
          ).rows as unknown as SoldCardRow[])
        : [];
      if (sold.length > 0) {
        const lineUnitPriceOf = (scanId: string) =>
          lines[lineOf.get(scanId) ?? 0]?.unitPrice ?? null;
        await tx.insert(cardSales).values(
          sold.map((card) => ({
            orgId,
            orderId: row.id,
            scanId: card.scan_id,
            orderRef: lines[lineOf.get(card.scan_id) ?? 0]?.orderRef ?? null,
            cardId: card.card_id,
            gameKey: card.game_key,
            lang: card.lang,
            cardName: card.name,
            setCode: card.set_code,
            collectorNumber: card.collector_number,
            isFoil: card.is_foil,
            condition: card.condition,
            salePrice:
              lineUnitPriceOf(card.scan_id) ?? sellPriceByScanId.get(card.scan_id) ?? null,
            acquisitionCost:
              card.acquisition_currency === currency
                ? card.acquisition_cost
                : null,
            intakeLotId: card.intake_lot_id,
            currency,
            collectionName: card.collection_name,
            soldByUserId: c.get("userId"),
            soldAt: now,
          })),
        );
      }
      for (const card of sold) {
        imageKeys.push(card.image_key, card.back_image_key);
        const list = removedByCollection.get(card.collection_guid) ?? [];
        list.push(card.scan_id);
        removedByCollection.set(card.collection_guid, list);
      }
      await tx
        .update(fulfilmentOrders)
        .set({
          status: "fulfilled",
          lines,
          closedAt: now,
          closedByUserId: c.get("userId"),
          updatedAt: now,
        })
        .where(eq(fulfilmentOrders.id, row.id));
      await logActivity(audit, {
        action: "order.fulfilled",
        summary: row.name,
        details: {
          orderGuid: row.guid,
          sold: sold.length,
          readyForPickup: readyForPickupScanIds.size,
        },
      });
      committed = true;
      const data: OrderFulfilResult = {
        sold: sold.length,
        readyForPickup: readyForPickupScanIds.size,
      };
      return { success: true, data };
    });
    if (!committed || response.status !== 200) return response;
    deleteScanImages(imageKeys);
    for (const [collectionGuid, scanIds] of removedByCollection) {
      emitToSession(orgId, collectionGuid, "cards_removed", { scanIds });
      emitToOrg(orgId, "collections_changed", { guid: collectionGuid });
    }
    return response;
  })
  .put("/orders/:guid/picked", requireAuth, requireOrg, async (c) => {
    const body = await readJson<OrderPickedInput>(c);
    const scanIds = validScanIds(body.scanIds);
    if (scanIds.size === 0 || typeof body.isPicked !== "boolean") {
      return c.json({ success: false, message: "Invalid picked cards." }, 400);
    }
    const isPicked = body.isPicked;
    const assignmentEnabled = await isPickAssignmentEnabled(c);
    return businessQuery(c, async (tx, access, audit) => {
      if (!access.canFulfilOrders) return BUSINESS_FORBIDDEN_RESULT;
      const row = await findOrderForUpdate(tx, c.get("orgId"), c.req.param("guid"));
      if (!row) return notFound(PICK_NOT_FOUND_MESSAGE);
      if (row.status !== "open") return { success: false, message: PICK_CLOSED_MESSAGE };
      const assignmentFailure = assignmentEnabled
        ? await claimPicksForPicking(tx, audit, [row], c.get("userId"))
        : null;
      if (assignmentFailure) return { success: false, message: assignmentFailure };
      const lines = orderLinesWithPicks(toOrderLines(row.lines), scanIds, isPicked);
      await tx
        .update(fulfilmentOrders)
        .set({ lines, updatedAt: new Date() })
        .where(eq(fulfilmentOrders.id, row.id));
      return { success: true, data: null };
    });
  })
  .put("/orders/:guid/order-bins", requireAuth, requireOrg, async (c) => {
    const body = await readJson<OrderBinsInput>(c);
    const assignmentEnabled = await isPickAssignmentEnabled(c);
    return businessQuery(c, async (tx, access, audit) => {
      if (access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      if (!access.canFulfilOrders) return BUSINESS_FORBIDDEN_RESULT;
      const orgId = c.get("orgId");
      const row = await findOrder(tx, orgId, c.req.param("guid"));
      if (!row) return notFound(PICK_NOT_FOUND_MESSAGE);
      if (row.status !== "open") {
        return { success: false, message: "This pick is closed." };
      }
      const assignmentFailure = managePickFailure(row, c.get("userId"), access, assignmentEnabled);
      if (assignmentFailure) return { success: false, message: assignmentFailure };
      const lines = toOrderLines(row.lines);
      const orderBins = toOrderBins(body.orderBins, lines);
      const binCount = computeBinCount(await getModuleCount(tx, orgId));
      if (orderBinsError(orderBins, binCount)) {
        return { success: false, message: "Each order needs its own sorter bin." };
      }
      await tx
        .update(fulfilmentOrders)
        .set({ orderBins, updatedAt: new Date() })
        .where(eq(fulfilmentOrders.id, row.id));
      await logActivity(audit, {
        action: "order.updated",
        summary: row.name,
        details: { orderGuid: row.guid, orderBins },
      });
      return { success: true, data: null };
    });
  })
  .post("/orders/:guid/sort-preset", requireAuth, requireOrg, async (c) => {
    const assignmentEnabled = await isPickAssignmentEnabled(c);
    return businessQuery(c, async (tx, access, audit) => {
      if (access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      if (!access.canFulfilOrders) return BUSINESS_FORBIDDEN_RESULT;
      const orgId = c.get("orgId");
      const row = await findOrderForUpdate(tx, orgId, c.req.param("guid"));
      if (!row) return notFound(PICK_NOT_FOUND_MESSAGE);
      if (row.status !== "open") {
        return { success: false, message: "This pick is closed." };
      }
      const assignmentFailure = assignmentEnabled
        ? await claimPicksForPicking(tx, audit, [row], c.get("userId"))
        : null;
      if (assignmentFailure) return { success: false, message: assignmentFailure };
      const lines = toOrderLines(row.lines);
      const orderBins = toOrderBins(row.orderBins, lines);
      const binCount = computeBinCount(await getModuleCount(tx, orgId));
      if (
        !hasEveryOrderBin(orderSortRefsOf(lines), orderBins) ||
        orderBinsError(orderBins, binCount)
      ) {
        return { success: false, message: "Give every order a sorter bin first." };
      }
      const groups = pickOrderGroups(
        lines,
        await loadPullSheet(tx, orgId, lines),
        orderBins,
      );
      const gameKeys = orderSortPresetGameKeys(groups);
      if (gameKeys.length === 0) {
        return { success: false, message: "None of the orders have cards in stock." };
      }
      const presetLimitMessage = await binSetCreationLimitMessage(tx, orgId, gameKeys.length);
      if (presetLimitMessage) return { success: false, message: presetLimitMessage };
      const gameRows = await tx
        .select({ id: games.id, key: games.key, name: games.name })
        .from(games)
        .where(and(inArray(games.key, gameKeys), eq(games.isDeleted, false)));
      const presets: OrderSortPreset[] = [];
      for (const gameKey of gameKeys) {
        const game = gameRows.find((candidate) => candidate.key === gameKey);
        if (!game) continue;
        const baseName = (
          gameKeys.length > 1 ? `${row.name} ${game.name}` : row.name
        ).slice(0, SET_NAME_MAX_LENGTH);
        let name = baseName;
        for (
          let copy = 2;
          await binSetNameTaken(tx, orgId, game.id, name);
          copy++
        ) {
          const suffix = ` (${copy})`;
          name = `${baseName.slice(0, SET_NAME_MAX_LENGTH - suffix.length)}${suffix}`;
        }
        await tx
          .update(binSets)
          .set({ isActive: false })
          .where(activeBinSetWhere(binSets, orgId, game.id));
        await deactivatePresetWorkflows(tx, orgId, game.id);
        const [preset] = await tx
          .insert(binSets)
          .values({ name, isActive: true, skipSaving: true, gameId: game.id, orgId })
          .returning({ id: binSets.id, guid: binSets.guid });
        await tx.insert(bins).values(
          buildOrderSortPresetBins(groups, gameKey, binCount).map((bin) => ({
            ...binInsertValues(
              { binNumber: bin.binNumber, isCatchAll: bin.isCatchAll, rules: emptyRules() },
              preset.id,
              orgId,
            ),
            pickList: bin.pickList,
          })),
        );
        await normalizeOverflowBins(tx, preset.id);
        presets.push({ guid: preset.guid!, name, gameKey });
      }
      await logActivity(audit, {
        action: "order.sortPresetCreated",
        summary: row.name,
        details: {
          orderGuid: row.guid,
          presetGuids: presets.map((preset) => preset.guid),
        },
      });
      const data: OrderSortPresetResult = { presets };
      return { success: true, data };
    });
  })
  .post("/orders/:guid/cancel", requireAuth, requireOrg, async (c) => {
    const assignmentEnabled = await isPickAssignmentEnabled(c);
    return businessQuery(c, async (tx, access, audit) => {
      if (!access.canFulfilOrders) return BUSINESS_FORBIDDEN_RESULT;
      const orgId = c.get("orgId");
      const row = await findOrderForUpdate(tx, orgId, c.req.param("guid"));
      if (!row) return notFound(PICK_NOT_FOUND_MESSAGE);
      const failure =
        managePickFailure(row, c.get("userId"), access, assignmentEnabled) ??
        (await cancelOrderRow(tx, audit, orgId, c.get("userId"), row));
      return failure ? { success: false, message: failure } : { success: true, data: null };
    });
  })
  .delete("/orders/:guid", requireAuth, requireOrg, async (c) => {
    const assignmentEnabled = await isPickAssignmentEnabled(c);
    return businessQuery(c, async (tx, access, audit) => {
      if (!access.canFulfilOrders) return BUSINESS_FORBIDDEN_RESULT;
      const row = await findOrder(tx, c.get("orgId"), c.req.param("guid"));
      if (!row) return notFound(PICK_NOT_FOUND_MESSAGE);
      const failure =
        managePickFailure(row, c.get("userId"), access, assignmentEnabled) ??
        (await deleteOrderRow(tx, row));
      return failure ? { success: false, message: failure } : { success: true, data: null };
    });
  })
  .get("/orders/:guid/lines/:lineIndex/substitutes", requireAuth, requireOrg, (c) =>
    businessQuery(c, async (tx, access, audit) => {
      if (!access.canFulfilOrders) return BUSINESS_FORBIDDEN_RESULT;
      const orgId = c.get("orgId");
      const row = await findOrder(tx, orgId, c.req.param("guid"));
      if (!row) return notFound(PICK_NOT_FOUND_MESSAGE);
      if (row.status !== "open") return { success: false, message: PICK_CLOSED_MESSAGE };
      const line = toOrderLines(row.lines)[Number(c.req.param("lineIndex"))];
      if (!line) return notFound(PICK_LINE_NOT_FOUND_MESSAGE);
      const data: OrderLineSubstitute[] = await loadOrderLineSubstitutes(tx, orgId, line);
      return { success: true, data };
    }),
  )
  .post("/orders/:guid/substitute", requireAuth, requireOrg, async (c) => {
    const body = await readJson<OrderLineSubstituteInput>(c);
    const scanId = typeof body.scanId === "string" ? body.scanId : "";
    const lineIndex = Number(body.lineIndex);
    if (!UUID_PATTERN.test(scanId) || !Number.isInteger(lineIndex) || lineIndex < 0) {
      return c.json({ success: false, message: "Invalid substitute." }, 400);
    }
    const assignmentEnabled = await isPickAssignmentEnabled(c);
    return businessQuery(c, async (tx, access, audit) => {
      if (!access.canFulfilOrders) return BUSINESS_FORBIDDEN_RESULT;
      const orgId = c.get("orgId");
      const row = await findOrder(tx, orgId, c.req.param("guid"));
      if (!row) return notFound(PICK_NOT_FOUND_MESSAGE);
      if (row.status !== "open") return { success: false, message: PICK_CLOSED_MESSAGE };
      const assignmentFailure = managePickFailure(row, c.get("userId"), access, assignmentEnabled);
      if (assignmentFailure) return { success: false, message: assignmentFailure };
      const lines = toOrderLines(row.lines);
      const line = lines[lineIndex];
      if (!line) return notFound(PICK_LINE_NOT_FOUND_MESSAGE);
      if (!(await isOrderLineSubstituteAvailable(tx, orgId, line, scanId))) {
        return { success: false, message: PICK_SUBSTITUTE_UNAVAILABLE_MESSAGE };
      }
      const allocated = await allocateOrderLines(
        tx,
        orgId,
        row.id,
        lines.map((candidate, index) =>
          index === lineIndex
            ? { ...candidate, allocations: [...candidate.allocations, scanId] }
            : candidate,
        ),
      );
      if (!allocated[lineIndex].allocations.includes(scanId)) {
        return { success: false, message: PICK_LINE_FULL_MESSAGE };
      }
      await tx
        .update(fulfilmentOrders)
        .set({ lines: allocated, updatedAt: new Date() })
        .where(eq(fulfilmentOrders.id, row.id));
      await logActivity(audit, {
        action: "order.updated",
        summary: row.name,
        details: { orderGuid: row.guid, substitutedLine: line.name, scanId },
      });
      return { success: true, data: null };
    });
  })
  .post("/orders/bulk", requireAuth, requireOrg, async (c) => {
    const input = await readJson<OrderBulkActionInput>(c);
    const assignmentEnabled = await isPickAssignmentEnabled(c);
    return businessQuery(c, async (tx, access, audit) => {
      if (!access.canFulfilOrders) return BUSINESS_FORBIDDEN_RESULT;
      const action = ORDER_BULK_ACTIONS.find((candidate) => candidate === input.action);
      const orderGuids = Array.isArray(input.orderGuids)
        ? [...new Set(input.orderGuids.filter((guid) => typeof guid === "string" && UUID_PATTERN.test(guid)))]
        : [];
      if (!action || orderGuids.length === 0 || orderGuids.length > ORDER_BULK_ACTION_MAX) {
        return { success: false, message: "Invalid bulk pick request." };
      }
      const orgId = c.get("orgId");
      const rows = await tx.query.fulfilmentOrders.findMany({
        where: and(
          inArray(fulfilmentOrders.guid, orderGuids),
          eq(fulfilmentOrders.orgId, orgId),
          eq(fulfilmentOrders.isDeleted, false),
        ),
      });
      let updated = 0;
      for (const row of rows) {
        const failure =
          managePickFailure(row, c.get("userId"), access, assignmentEnabled) ??
          (action === "allocate"
            ? await allocateOrderRow(tx, orgId, row)
            : action === "cancel"
              ? await cancelOrderRow(tx, audit, orgId, c.get("userId"), row)
              : await deleteOrderRow(tx, row));
        if (!failure) updated += 1;
      }
      const data: OrderBulkActionResult = {
        updated,
        skipped: orderGuids.length - updated,
      };
      return { success: true, data };
    });
  })
  .post("/orders/bulk-assignee", requireAuth, requireOrg, async (c) => {
    if (!(await isPickAssignmentEnabled(c))) return c.json(notFound(PICK_NOT_FOUND_MESSAGE));
    const input = await readJson<OrderBulkAssigneeInput>(c);
    const orderGuids = Array.isArray(input.orderGuids)
      ? [...new Set(input.orderGuids.filter((guid) => typeof guid === "string" && UUID_PATTERN.test(guid)))]
      : [];
    if (
      (input.userId !== null && typeof input.userId !== "string") ||
      orderGuids.length === 0 ||
      orderGuids.length > ORDER_BULK_ACTION_MAX
    ) {
      return c.json({ success: false, message: "Invalid bulk assign request." }, 400);
    }
    const userId = c.get("userId");
    const assignedToUserId = input.userId;
    const assignees = assignedToUserId ? await loadPickAssignees(c.get("orgId")) : [];
    return businessQuery(c, async (tx, access, audit) => {
      if (access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      if (!access.canFulfilOrders) return BUSINESS_FORBIDDEN_RESULT;
      const rows = await tx.query.fulfilmentOrders.findMany({
        where: and(
          inArray(fulfilmentOrders.guid, orderGuids),
          eq(fulfilmentOrders.orgId, c.get("orgId")),
          eq(fulfilmentOrders.isDeleted, false),
          eq(fulfilmentOrders.status, "open"),
        ),
      });
      let updated = 0;
      for (const row of rows) {
        if (pickAssigneeChangeFailure(row, userId, assignedToUserId, access, assignees)) continue;
        if (row.assignedToUserId !== assignedToUserId) {
          await setPickAssignee(tx, audit, row, assignedToUserId);
        }
        updated += 1;
      }
      const data: OrderBulkActionResult = { updated, skipped: orderGuids.length - updated };
      return { success: true, data };
    });
  });
