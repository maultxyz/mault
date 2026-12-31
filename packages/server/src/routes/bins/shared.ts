import {
  computeBinCount,
  LOW_MATCH_PERCENT_MAX,
  OVERRIDE_PRIORITY_MAX,
  parseLegacyCatchAllThreshold,
  type BinConfig,
  type BinRuleGroup,
  type BinSet,
  type DefaultBinInit,
  type OrderSortList,
  type RepackSlot,
  REPACK_UNIQUE_BY_PRINTING,
  SCAN_ONLY_DEFAULT_BIN,
  mergePickListEntries,
  PICK_LIST_MODES,
  toPickList,
  type PickList,
  type PickListInput,
} from "@magic-vault/shared";
import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { loadBinEmptiedTimes } from "../../lib/bin-emptying";
import {
  assignedBinNumbers,
  loadFillLocations,
  toClaimedStorageLocation,
} from "../../lib/storage-fill-claims";
import type { FillLocationRow } from "../../lib/interfaces/storage-locations";
import type { BinRow } from "../../lib/interfaces/bins";
import { listOrgDevices } from "../../lib/devices";
import type { Transaction } from "../../db";
import { bins, binSets } from "../../db/schema";
import { CONFIG_AUDIT_ACTIONS } from "../../lib/constants/audit";
import type { AuditRecorder } from "../../lib/interfaces/audit";

export async function getModuleCount(
  tx: Transaction,
  orgId: string,
): Promise<number> {
  const devices = await listOrgDevices(tx, orgId);
  return Math.max(...devices.map((d) => d.moduleCount));
}

export function toIsDisabled(
  value: boolean | undefined,
  isCatchAll: boolean | undefined,
): boolean {
  return !isCatchAll && value === true;
}

export function toMaxCopies(
  value: number | null | undefined,
  isCatchAll: boolean | undefined,
): number | null {
  if (isCatchAll || value == null) return null;
  return Number.isInteger(value) && value >= 1 ? value : null;
}

export function toMaxCards(value: number | null | undefined): number | null {
  if (value == null) return null;
  return Number.isInteger(value) && value >= 1 ? value : null;
}

export function toRepackPriority(
  value: number | null | undefined,
  isCatchAll: boolean | undefined,
): number | null {
  if (isCatchAll || value == null) return null;
  return Number.isInteger(value) && value >= 1 ? value : null;
}

export function toMaxCopiesBy(
  value: string | null | undefined,
  isCatchAll: boolean | undefined,
  maxCopies: number | null,
): string | null {
  if (isCatchAll || maxCopies == null) return null;
  const trimmed = value?.trim();
  return trimmed && trimmed !== REPACK_UNIQUE_BY_PRINTING ? trimmed : null;
}

export function toBinPickList(
  value: PickListInput | null | undefined,
  isCatchAll: boolean | undefined,
  previous: unknown,
): PickList | null {
  const current = toPickList(previous);
  if (isCatchAll) return null;
  if (value === undefined) return current;
  if (value === null || !PICK_LIST_MODES.includes(value.mode)) return null;
  return {
    mode: value.mode,
    entries: mergePickListEntries(
      Array.isArray(value.entries) ? value.entries : [],
      current?.entries ?? [],
    ),
  };
}

export function resetPickList(value: unknown): PickList | null {
  const pickList = toPickList(value);
  return pickList
    ? {
        ...pickList,
        entries: pickList.entries.map((entry) => ({ ...entry, found: 0 })),
      }
    : null;
}

export function toOverflowBin(
  value: number | null | undefined,
  binNumber: number,
): number | null {
  if (value == null) return null;
  return Number.isInteger(value) && value >= 1 && value !== binNumber
    ? value
    : null;
}

export function toOverridePriority(
  value: number | null | undefined,
  isCatchAll: boolean | undefined,
  isOverride: boolean | undefined,
): number | null {
  if ((!isCatchAll && !isOverride) || value == null) return null;
  return Number.isInteger(value) && value >= 1 && value <= OVERRIDE_PRIORITY_MAX
    ? value
    : null;
}

export function toLowMatchPercent(
  value: number | null | undefined,
  isCatchAll: boolean | undefined,
): number | null {
  if (!isCatchAll || value == null) return null;
  return Number.isFinite(value) && value > 0 && value <= LOW_MATCH_PERCENT_MAX
    ? value
    : null;
}

export function fromLegacyCatchAllRules(config: {
  rules: BinRuleGroup;
  isCatchAll?: boolean;
  lowMatchPercent?: number | null;
}): { rules: BinRuleGroup; lowMatchPercent: number | null } {
  if (!config.isCatchAll) return { rules: config.rules, lowMatchPercent: null };
  if (config.lowMatchPercent !== undefined) {
    return { rules: config.rules, lowMatchPercent: config.lowMatchPercent };
  }
  const legacy = parseLegacyCatchAllThreshold(config.rules);
  return legacy == null
    ? { rules: config.rules, lowMatchPercent: null }
    : { rules: { ...config.rules, conditions: [] }, lowMatchPercent: legacy };
}

export function binInsertValues(
  b: DefaultBinInit,
  binSetId: number,
  orgId: string,
) {
  const { rules, lowMatchPercent } = fromLegacyCatchAllRules(b);
  const maxCopies = toMaxCopies(b.maxCopies, b.isCatchAll);
  return {
    binNumber: b.binNumber,
    rules,
    isCatchAll: b.isCatchAll,
    isOverride: !b.isCatchAll && b.isOverride === true,
    overridePriority: toOverridePriority(
      b.overridePriority,
      b.isCatchAll,
      b.isOverride,
    ),
    lowMatchPercent: toLowMatchPercent(lowMatchPercent, b.isCatchAll),
    maxCopies,
    maxCopiesBy: toMaxCopiesBy(b.maxCopiesBy, b.isCatchAll, maxCopies),
    maxCards: toMaxCards(b.maxCards),
    overflowBin: toOverflowBin(b.overflowBin, b.binNumber),
    isDisabled: toIsDisabled(b.isDisabled, b.isCatchAll),
    binSet: binSetId,
    orgId,
  };
}

export function emptyRules(): BinRuleGroup {
  return {
    id: crypto.randomUUID(),
    combinator: "and" as const,
    conditions: [],
  };
}

function toBinConfig(
  bin: BinRow,
  emptiedTimes: Map<number, number>,
  fillLocations: Map<number, FillLocationRow>,
): BinConfig {
  return {
    guid: bin.guid!,
    binNumber: bin.binNumber,
    rules: bin.rules as BinRuleGroup,
    isCatchAll: bin.isCatchAll,
    isOverride: bin.isOverride,
    overridePriority: bin.overridePriority,
    lowMatchPercent: bin.lowMatchPercent,
    maxCopies: bin.maxCopies,
    maxCopiesBy: bin.maxCopiesBy,
    maxCards: bin.maxCards,
    overflowBin: bin.overflowBin,
    isDisabled: bin.isDisabled,
    pickList: bin.isCatchAll ? null : toPickList(bin.pickList),
    repackPriority: bin.repackPriority,
    lastEmptiedAt: emptiedTimes.get(bin.binNumber) ?? null,
    claimedStorageLocation: toClaimedStorageLocation(
      bin.claimedStorageLocationId == null || bin.isCatchAll
        ? undefined
        : fillLocations.get(bin.claimedStorageLocationId),
    ),
    ...(bin.emptyIntoCollection && !bin.emptyIntoCollection.isDeleted
      ? { emptyIntoCollectionGuid: bin.emptyIntoCollection.guid }
      : {}),
  };
}

function toBinSet(row: {
  guid: string | null;
  name: string;
  isActive: boolean;
  autoAssignField: string | null;
  scanOnly: boolean;
  scanOnlyBin: number | null;
  isRepackMode: boolean;
  repackSlots: unknown;
  repackUniqueBy: string | null;
  repackSiftRules: unknown;
  repackMultiplePacks: boolean;
  repackAllowedDuplicates: number;
  isAlphabetMode: boolean;
  alphabetPass: number;
  alphabetPrefix: string;
  alphabetIgnoredWords: string[];
  isChaosMode: boolean;
  chaosBinSize: number | null;
  isOrderSortMode: boolean;
  orderSort: OrderSortList | null;
  orderSortConditions: string[];
  orderSortPath: number[];
  orderSortStepStartedAt: Date | null;
  skipSaving: boolean;
  isResortMode: boolean;
  matchGameKeys: string[];
  fillStorageLocationIds: number[];
  fillStorageLocationBins: Record<string, number | number[]>;
  description: string;
  createdAt: Date;
  updatedAt: Date;
  bins: BinRow[];
  game: {
    guid: string | null;
    key: string;
    name: string;
  } | null;
}, emptiedTimes: Map<number, number>, fillLocations: Map<number, FillLocationRow>): BinSet {
  return {
    guid: row.guid!,
    name: row.name,
    isActive: row.isActive,
    autoAssignField: row.autoAssignField,
    scanOnly: row.scanOnly,
    scanOnlyBin: row.scanOnlyBin,
    isRepackMode: row.isRepackMode,
    repackSlots: (row.repackSlots as RepackSlot[] | null) ?? [],
    repackUniqueBy: row.repackUniqueBy,
    repackSiftRules: (row.repackSiftRules as BinRuleGroup | null) ?? null,
    repackMultiplePacks: row.repackMultiplePacks,
    repackAllowedDuplicates: row.repackAllowedDuplicates,
    isAlphabetMode: row.isAlphabetMode,
    alphabetPass: row.alphabetPass,
    alphabetPrefix: row.alphabetPrefix,
    alphabetIgnoredWords: row.alphabetIgnoredWords,
    isChaosMode: row.isChaosMode,
    chaosBinSize: row.chaosBinSize,
    ...(row.isOrderSortMode || row.orderSort
      ? {
          isOrderSortMode: row.isOrderSortMode,
          orderSort: row.orderSort,
          orderSortConditions: row.orderSortConditions,
          orderSortPath: row.orderSortPath,
          orderSortStepStartedAt: row.orderSortStepStartedAt?.getTime() ?? null,
        }
      : {}),
    skipSaving: row.skipSaving,
    isResortMode: row.isResortMode,
    matchGameKeys: row.matchGameKeys,
    fillStorageLocationGuids: row.fillStorageLocationIds
      .map((id) => fillLocations.get(id)?.guid)
      .filter((guid): guid is string => guid != null),
    ...(Object.keys(row.fillStorageLocationBins).length > 0
      ? {
          fillStorageLocationBins: Object.fromEntries(
            row.fillStorageLocationIds.flatMap((id) => {
              const guid = fillLocations.get(id)?.guid;
              const binNumbers = assignedBinNumbers(row.fillStorageLocationBins, id);
              return guid == null || binNumbers.length === 0 ? [] : [[guid, binNumbers]];
            }),
          ),
        }
      : {}),
    description: row.description,
    bins: row.bins.map((bin) => toBinConfig(bin, emptiedTimes, fillLocations)),
    game: row.game
      ? {
          guid: row.game.guid!,
          key: row.game.key,
          name: row.game.name,
        }
      : null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

const binSetQuery = {
  columns: {
    guid: true,
    name: true,
    isActive: true,
    autoAssignField: true,
    scanOnly: true,
    scanOnlyBin: true,
    isRepackMode: true,
    repackSlots: true,
    repackUniqueBy: true,
    repackSiftRules: true,
    repackMultiplePacks: true,
    repackAllowedDuplicates: true,
    isAlphabetMode: true,
    alphabetPass: true,
    alphabetPrefix: true,
    alphabetIgnoredWords: true,
    isChaosMode: true,
    chaosBinSize: true,
    isOrderSortMode: true,
    orderSort: true,
    orderSortConditions: true,
    orderSortPath: true,
    orderSortStepStartedAt: true,
    skipSaving: true,
    isResortMode: true,
    matchGameKeys: true,
    fillStorageLocationIds: true,
    fillStorageLocationBins: true,
    description: true,
    createdAt: true,
    updatedAt: true,
  },
  with: {
    bins: {
      where: eq(bins.isDeleted, false),
      columns: {
        guid: true,
        binNumber: true,
        rules: true,
        isCatchAll: true,
        isOverride: true,
        overridePriority: true,
        lowMatchPercent: true,
        maxCopies: true,
        maxCopiesBy: true,
        maxCards: true,
        overflowBin: true,
        isDisabled: true,
        pickList: true,
        repackPriority: true,
        claimedStorageLocationId: true,
      },
      with: {
        emptyIntoCollection: { columns: { guid: true, isDeleted: true } },
      },
    },
    game: {
      columns: { guid: true, key: true, name: true },
    },
  },
} as const;

export async function loadSets(
  tx: Transaction,
  orgId: string,
  emptiedTimesCollectionId?: number,
) {
  const rows = await tx.query.binSets.findMany({
    ...binSetQuery,
    where: (binSets, { eq, and }) =>
      and(eq(binSets.orgId, orgId), eq(binSets.isDeleted, false)),
    orderBy: (binSets, { desc }) => [desc(binSets.updatedAt)],
  });
  const emptiedTimes = await loadBinEmptiedTimes(
    tx,
    orgId,
    emptiedTimesCollectionId,
  );
  const fillLocations = await loadFillLocations(tx, [
    ...new Set(
      rows.flatMap((row) => [
        ...row.fillStorageLocationIds,
        ...row.bins.flatMap((bin) =>
          bin.claimedStorageLocationId == null ? [] : [bin.claimedStorageLocationId],
        ),
      ]),
    ),
  ]);
  return {
    message: "Loaded sets.",
    success: true,
    data: rows.map((row) => toBinSet(row, emptiedTimes, fillLocations)),
  };
}

export async function loadBinConfigs(
  tx: Transaction,
  orgId: string,
  binSetId: number,
): Promise<BinConfig[]> {
  const rows = await tx.query.bins.findMany({
    where: (t, { eq, and }) => and(eq(t.binSet, binSetId), eq(t.isDeleted, false)),
    columns: binSetQuery.with.bins.columns,
    with: binSetQuery.with.bins.with,
  });
  const emptiedTimes = await loadBinEmptiedTimes(tx, orgId);
  const claimedLocations = await loadFillLocations(
    tx,
    rows.flatMap((row) =>
      row.claimedStorageLocationId == null ? [] : [row.claimedStorageLocationId],
    ),
  );
  return rows.map((row) => toBinConfig(row, emptiedTimes, claimedLocations));
}

export async function snapshotBinSet(
  tx: Transaction,
  audit: AuditRecorder,
  binSetId: number,
  binSetGuid: string,
  orgId: string,
) {
  const rows = await tx.query.bins.findMany({
    where: (bins, { eq, and }) =>
      and(eq(bins.binSet, binSetId), eq(bins.isDeleted, false)),
    columns: {
      guid: true,
      binNumber: true,
      rules: true,
      isCatchAll: true,
      isOverride: true,
      overridePriority: true,
      lowMatchPercent: true,
      maxCopies: true,
      maxCopiesBy: true,
      maxCards: true,
      overflowBin: true,
      isDisabled: true,
      pickList: true,
      repackPriority: true,
    },
  });
  const snapshot: BinConfig[] = rows.map((r) => ({
    guid: r.guid!,
    binNumber: r.binNumber,
    rules: r.rules as BinRuleGroup,
    isCatchAll: r.isCatchAll,
    isOverride: r.isOverride,
    overridePriority: r.overridePriority,
    lowMatchPercent: r.lowMatchPercent,
    maxCopies: r.maxCopies,
    maxCopiesBy: r.maxCopiesBy,
    maxCards: r.maxCards,
    overflowBin: r.overflowBin,
    isDisabled: r.isDisabled,
    pickList: r.isCatchAll ? null : toPickList(r.pickList),
    repackPriority: r.repackPriority,
  }));
  await audit.record({
    entityType: "binSet",
    entityId: binSetGuid,
    action: CONFIG_AUDIT_ACTIONS.binSet.saved,
    after: snapshot,
  });
}

export async function resolveGameId(
  tx: Transaction,
  gameGuid: string | undefined,
): Promise<number | null> {
  if (!gameGuid) return null;
  const game = await tx.query.games.findFirst({
    where: (t, { eq, and }) =>
      and(eq(t.guid, gameGuid), eq(t.isDeleted, false)),
    columns: { id: true },
  });
  return game?.id ?? null;
}

export function activeBinSetWhere(
  t: (typeof binSets)["_"]["columns"],
  orgId: string,
  gameId: number | null,
) {
  return and(
    eq(t.isActive, true),
    gameId === null ? isNull(t.gameId) : eq(t.gameId, gameId),
    eq(t.orgId, orgId),
    eq(t.isDeleted, false),
  );
}

export function shownBinSetQuery(orgId: string, gameId: number | null) {
  return {
    where: (t: (typeof binSets)["_"]["columns"]) =>
      and(
        gameId === null ? isNull(t.gameId) : eq(t.gameId, gameId),
        eq(t.orgId, orgId),
        eq(t.isDeleted, false),
      ),
    orderBy: (t: (typeof binSets)["_"]["columns"]) => [
      desc(t.isActive),
      desc(t.updatedAt),
    ],
  };
}

export function editableBinSetWhere(
  t: (typeof binSets)["_"]["columns"],
  orgId: string,
  gameId: number | null,
  presetGuid: string | undefined,
) {
  return presetGuid
    ? and(eq(t.guid, presetGuid), eq(t.orgId, orgId), eq(t.isDeleted, false))
    : activeBinSetWhere(t, orgId, gameId);
}

export async function binSetNameTaken(
  tx: Transaction,
  orgId: string,
  gameId: number | null,
  name: string,
  excludeGuid?: string,
): Promise<boolean> {
  const trimmed = name.trim().toLowerCase();
  const existing = await tx.query.binSets.findFirst({
    where: (t, { eq, and, isNull }) =>
      and(
        eq(t.orgId, orgId),
        eq(t.isDeleted, false),
        gameId === null ? isNull(t.gameId) : eq(t.gameId, gameId),
        sql`lower(trim(${t.name})) = ${trimmed}`,
      ),
    columns: { guid: true },
  });
  if (!existing) return false;
  return existing.guid !== excludeGuid;
}

export async function normalizeOverflowBins(
  tx: Transaction,
  binSetId: number,
) {
  const rows = await tx.query.bins.findMany({
    where: (t, { eq, and }) =>
      and(eq(t.binSet, binSetId), eq(t.isDeleted, false)),
    columns: {
      id: true,
      binNumber: true,
      isCatchAll: true,
      isOverride: true,
      overflowBin: true,
      rules: true,
      pickList: true,
    },
  });
  const unusableTargets = new Set(
    rows
      .filter((r) => r.isCatchAll || r.pickList != null)
      .map((r) => r.binNumber),
  );
  const isInvalid = (r: (typeof rows)[number]) =>
    r.overflowBin != null &&
    (r.overflowBin === r.binNumber ||
      r.pickList != null ||
      unusableTargets.has(r.overflowBin));

  const invalidIds = rows.filter(isInvalid).map((r) => r.id);
  if (invalidIds.length > 0) {
    await tx
      .update(bins)
      .set({ overflowBin: null, updatedAt: new Date() })
      .where(inArray(bins.id, invalidIds));
  }

  const targets = new Set(
    rows
      .filter((r) => r.overflowBin != null && !isInvalid(r))
      .map((r) => r.overflowBin),
  );
  const claimedIds = rows
    .filter(
      (r) =>
        targets.has(r.binNumber) &&
        (r.isOverride || (r.rules as BinRuleGroup).conditions.length > 0),
    )
    .map((r) => r.id);
  if (claimedIds.length > 0) {
    await tx
      .update(bins)
      .set({
        rules: emptyRules(),
        isOverride: false,
        overridePriority: null,
        updatedAt: new Date(),
      })
      .where(inArray(bins.id, claimedIds));
  }
}

export async function resetAutoAssignBins(tx: Transaction, binSetId: number) {
  await tx
    .update(bins)
    .set({
      rules: emptyRules(),
      isOverride: false,
      overridePriority: null,
      maxCopies: null,
      maxCopiesBy: null,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(bins.binSet, binSetId),
        eq(bins.isCatchAll, false),
        eq(bins.isDeleted, false),
      ),
    );
}

export async function clearAllBinRules(tx: Transaction, binSetId: number) {
  await tx
    .update(bins)
    .set({ rules: emptyRules(), updatedAt: new Date() })
    .where(and(eq(bins.binSet, binSetId), eq(bins.isDeleted, false)));
}

export async function applyScanOnlyBins(
  tx: Transaction,
  binSetId: number,
  orgId: string,
  catchAllBinNumber: number = SCAN_ONLY_DEFAULT_BIN,
) {
  await tx
    .update(bins)
    .set({
      rules: emptyRules(),
      isCatchAll: false,
      isOverride: false,
      overridePriority: null,
      lowMatchPercent: null,
      updatedAt: new Date(),
    })
    .where(and(eq(bins.binSet, binSetId), eq(bins.isDeleted, false)));

  const catchAllBin = await tx.query.bins.findFirst({
    where: (t, { eq, and }) =>
      and(
        eq(t.binSet, binSetId),
        eq(t.binNumber, catchAllBinNumber),
        eq(t.isDeleted, false),
      ),
    columns: { id: true },
  });

  if (catchAllBin) {
    await tx
      .update(bins)
      .set({ isCatchAll: true, isDisabled: false, updatedAt: new Date() })
      .where(eq(bins.id, catchAllBin.id));
  } else {
    await tx.insert(bins).values({
      binNumber: catchAllBinNumber,
      rules: emptyRules(),
      isCatchAll: true,
      isOverride: false,
      binSet: binSetId,
      orgId,
    });
  }
  await normalizeOverflowBins(tx, binSetId);
}

export async function insertPresetWithEmptyBins(
  tx: Transaction,
  preset: {
    orgId: string;
    gameId: number | null;
    name: string;
    skipSaving?: boolean;
    initialBins?: DefaultBinInit[];
  },
): Promise<void> {
  const [newBinSet] = await tx
    .insert(binSets)
    .values({
      name: preset.name,
      isActive: true,
      resortStartedAt: new Date(),
      gameId: preset.gameId,
      orgId: preset.orgId,
      skipSaving: preset.skipSaving ?? false,
    })
    .returning({ id: binSets.id });
  const binsToInsert: DefaultBinInit[] =
    preset.initialBins ??
    Array.from(
      { length: computeBinCount(await getModuleCount(tx, preset.orgId)) },
      (_, i) => ({
        binNumber: i + 1,
        rules: emptyRules(),
        isCatchAll: false,
        isOverride: false,
      }),
    );
  await tx
    .insert(bins)
    .values(binsToInsert.map((b) => binInsertValues(b, newBinSet.id, preset.orgId)));
  await normalizeOverflowBins(tx, newBinSet.id);
}
