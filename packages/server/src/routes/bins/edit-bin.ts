import type { BinRuleGroup, PickListInput } from "@magic-vault/shared";
import { and, eq } from "drizzle-orm";
import { Hono } from "hono";
import { auditedQuery } from "../../lib/audit/audited-query";
import { bins } from "../../db/schema";
import { isValidBinNumber } from "../../lib/bin-set-limits";
import { isRuleGroupWithinLimits } from "../../lib/rule-groups";
import { reclaimFillLocations } from "../../lib/storage-fill-claims";
import {
  isBinEmptyIntoCollectionEnabledFor,
  resolveEmptyIntoCollectionId,
} from "../../lib/bin-empty-into-collection";
import {
  INVALID_EMPTY_INTO_COLLECTION,
  INVALID_EMPTY_INTO_COLLECTION_MESSAGE,
} from "../../lib/constants/bin-empty-into-collection";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import {
  resolveGameId,
  snapshotBinSet,
  toIsDisabled,
  toLowMatchPercent,
  toMaxCards,
  toMaxCopies,
  toMaxCopiesBy,
  toOverflowBin,
  toOverridePriority,
  toRepackPriority,
  editableBinSetWhere,
  emptyRules,
  normalizeOverflowBins,
  toBinPickList,
  loadBinConfigs,
} from "./shared";

export const editBinRoute = new Hono<AppEnv>().put(
  "/bins/:binNumber",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const binNumber = parseInt(c.req.param("binNumber"));
    const gameGuid = c.req.query("gameGuid");
    const presetGuid = c.req.query("presetGuid");
    const {
      rules,
      isCatchAll,
      isOverride,
      overridePriority,
      lowMatchPercent,
      maxCopies,
      maxCopiesBy,
      maxCards,
      overflowBin,
      isDisabled,
      pickList,
      repackPriority,
      emptyIntoCollectionGuid,
    } = await c.req.json<{
      rules: BinRuleGroup;
      isCatchAll?: boolean;
      isOverride?: boolean;
      overridePriority?: number | null;
      lowMatchPercent?: number | null;
      maxCopies?: number | null;
      maxCopiesBy?: string | null;
      maxCards?: number | null;
      overflowBin?: number | null;
      isDisabled?: boolean;
      pickList?: PickListInput | null;
      repackPriority?: number | null;
      emptyIntoCollectionGuid?: string | null;
    }>();
    if (!isValidBinNumber(binNumber) || (rules !== undefined && !isRuleGroupWithinLimits(rules))) {
      return c.json({ success: false, message: "Invalid bin." }, 400);
    }
    const acceptsEmptyIntoCollection =
      emptyIntoCollectionGuid !== undefined &&
      (await isBinEmptyIntoCollectionEnabledFor(c));
    const result = await auditedQuery(c, async (tx, audit) => {
      const gameId = await resolveGameId(tx, gameGuid);
      const activeBinSet = await tx.query.binSets.findFirst({
        where: (t) => editableBinSetWhere(t, orgId, gameId, presetGuid),
        columns: { id: true, guid: true, gameId: true },
        with: {
          bins: {
            where: (bin, { eq }) => eq(bin.isDeleted, false),
            columns: {
              id: true,
              binNumber: true,
              isDisabled: true,
              overflowBin: true,
              pickList: true,
              repackPriority: true,
              maxCards: true,
              emptyIntoCollectionId: true,
            },
          },
        },
      });
      if (!activeBinSet)
        return { message: "No active set found.", success: false };

      const requestedEmptyIntoCollectionId = acceptsEmptyIntoCollection
        ? await resolveEmptyIntoCollectionId(
            tx,
            orgId,
            activeBinSet.gameId,
            emptyIntoCollectionGuid ?? null,
          )
        : undefined;
      if (requestedEmptyIntoCollectionId === INVALID_EMPTY_INTO_COLLECTION)
        return { message: INVALID_EMPTY_INTO_COLLECTION_MESSAGE, success: false };

      if (isCatchAll) {
        await tx
          .update(bins)
          .set({ isCatchAll: false, updatedAt: new Date() })
          .where(
            and(eq(bins.binSet, activeBinSet.id), eq(bins.isCatchAll, true)),
          );
      }

      const existing = activeBinSet.bins.find(
        (b) => b.binNumber === binNumber,
      );

      const nextPickList = toBinPickList(
        pickList,
        isCatchAll,
        existing?.pickList,
      );
      const isPickList = nextPickList != null;
      const nextMaxCopies = isPickList
        ? null
        : toMaxCopies(maxCopies, isCatchAll);
      const values = {
        rules: isPickList ? emptyRules() : rules,
        isCatchAll: isCatchAll ?? false,
        isOverride: !isCatchAll && !isPickList && isOverride === true,
        overridePriority: isPickList
          ? null
          : toOverridePriority(overridePriority, isCatchAll, isOverride),
        lowMatchPercent: toLowMatchPercent(lowMatchPercent, isCatchAll),
        maxCopies: nextMaxCopies,
        maxCopiesBy: toMaxCopiesBy(maxCopiesBy, isCatchAll, nextMaxCopies),
        pickList: nextPickList,
      };

      if (existing) {
        await tx
          .update(bins)
          .set({
            ...values,
            overflowBin: isPickList
              ? null
              : overflowBin === undefined
                ? existing.overflowBin
                : toOverflowBin(overflowBin, binNumber),
            isDisabled: toIsDisabled(
              isDisabled ?? existing.isDisabled,
              isCatchAll,
            ),
            repackPriority: toRepackPriority(
              repackPriority === undefined
                ? existing.repackPriority
                : repackPriority,
              isCatchAll,
            ),
            maxCards:
              maxCards === undefined ? existing.maxCards : toMaxCards(maxCards),
            emptyIntoCollectionId:
              requestedEmptyIntoCollectionId === undefined
                ? existing.emptyIntoCollectionId
                : requestedEmptyIntoCollectionId,
            updatedAt: new Date(),
          })
          .where(eq(bins.id, existing.id));
      } else {
        await tx.insert(bins).values({
          ...values,
          binNumber,
          overflowBin: isPickList ? null : toOverflowBin(overflowBin, binNumber),
          isDisabled: toIsDisabled(isDisabled, isCatchAll),
          repackPriority: toRepackPriority(repackPriority, isCatchAll),
          maxCards: toMaxCards(maxCards),
          emptyIntoCollectionId: requestedEmptyIntoCollectionId ?? null,
          binSet: activeBinSet.id,
          orgId,
        });
      }

      await normalizeOverflowBins(tx, activeBinSet.id);
      await snapshotBinSet(tx, audit, activeBinSet.id, activeBinSet.guid!, orgId);

      await reclaimFillLocations(tx, activeBinSet.id);
      return {
        message: "Successfully saved bin config.",
        success: true,
        data: await loadBinConfigs(tx, orgId, activeBinSet.id),
      };
    });
    return c.json(result);
  },
);
