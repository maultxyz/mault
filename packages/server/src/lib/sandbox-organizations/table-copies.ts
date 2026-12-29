import { sql, type SQL } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import {
  accuracyChecks,
  binHeights,
  binRoutes,
  binSets,
  bins,
  blockedGuests,
  cardPriceWatches,
  cardReservations,
  cardSales,
  collectionCards,
  collections,
  collectionValueSnapshots,
  csvExportTemplates,
  deviceAlerts,
  devices,
  feederConfigs,
  foilLightingCalibrationCards,
  fulfilmentOrders,
  heldCardPrices,
  importTemplates,
  intakeLots,
  ledRules,
  lookingForCards,
  moduleConfigs,
  notificationRules,
  orgBilling,
  orgDailyScanUsage,
  orgEvents,
  orgInventorySnapshots,
  orgProfiles,
  orgSettings,
  presetWorkflows,
  presetWorkflowSteps,
  shopCatalogs,
  soundClips,
  soundRules,
  storageLocations,
  tradeOffers,
  unmatchedCards,
} from "../../db/schema";
import type { OrgRowsCopy, SandboxCopyScope } from "../interfaces/sandbox-organizations";
import {
  copiedCardsJsonSql,
  copiedOrderLinesSql,
  copiedRowIdKeysSql,
  copiedRowIdSql,
  copiedRowIdsSql,
  copiedScanIdsSql,
  sandboxGuidSql,
  sandboxObjectKeySql,
  sourceColumnSql,
} from "./identifiers";

const NOTHING = sql`NULL`;

export function organizationTableCopies(
  scope: SandboxCopyScope,
  fileKeys: string[],
): OrgRowsCopy[] {
  const { sandboxOrgId } = scope;
  const idOf = (table: PgTable, column: PgColumn): SQL => copiedRowIdSql(sandboxOrgId, table, column);
  const idsOf = (table: PgTable, column: PgColumn): SQL => copiedRowIdsSql(sandboxOrgId, table, column);
  const guidOf = (column: PgColumn): SQL => sandboxGuidSql(sandboxOrgId, sourceColumnSql(column));
  const cardsOf = (column: PgColumn): SQL => copiedCardsJsonSql(sandboxOrgId, column);
  const fileOf = (column: PgColumn): SQL => sandboxObjectKeySql(scope, fileKeys, column);
  const guestOf = (column: PgColumn): SQL =>
    sql`md5(${sandboxOrgId}::text || ':' || ${sourceColumnSql(column)})`;
  const clipOf = (column: PgColumn): SQL =>
    sql`COALESCE(${idOf(soundClips, column)}, (SELECT c.id FROM ${soundClips} c WHERE c.id = ${sourceColumnSql(column)} AND c.org_id IS NULL))`;

  return [
    { table: orgBilling, overrides: { stripeCustomerId: NOTHING, stripeSubscriptionId: NOTHING } },
    { table: devices, overrides: { sorterLinkTokenHash: NOTHING } },
    { table: foilLightingCalibrationCards, overrides: { deviceId: idOf(devices, foilLightingCalibrationCards.deviceId) } },
    { table: binRoutes, overrides: { deviceId: idOf(devices, binRoutes.deviceId) } },
    { table: binHeights, overrides: { deviceId: idOf(devices, binHeights.deviceId) } },
    { table: moduleConfigs, overrides: { deviceId: idOf(devices, moduleConfigs.deviceId) } },
    { table: feederConfigs, overrides: { deviceId: idOf(devices, feederConfigs.deviceId) } },
    { table: deviceAlerts, overrides: { deviceId: idOf(devices, deviceAlerts.deviceId) } },
    { table: storageLocations, overrides: { labelShortCode: NOTHING } },
    {
      table: collections,
      overrides: {
        discordScanChannelId: NOTHING,
        discordScanThreadId: NOTHING,
        discordErrorChannelId: NOTHING,
        discordErrorThreadId: NOTHING,
      },
    },
    {
      table: intakeLots,
      overrides: {
        collectionId: idOf(collections, intakeLots.collectionId),
        destinationLocationId: idOf(storageLocations, intakeLots.destinationLocationId),
      },
    },
    {
      table: binSets,
      overrides: {
        fillStorageLocationIds: idsOf(storageLocations, binSets.fillStorageLocationIds),
        fillStorageLocationBins: copiedRowIdKeysSql(sandboxOrgId, storageLocations, binSets.fillStorageLocationBins),
      },
    },
    {
      table: bins,
      overrides: {
        binSet: idOf(binSets, bins.binSet),
        claimedStorageLocationId: idOf(storageLocations, bins.claimedStorageLocationId),
        emptyIntoCollectionId: idOf(collections, bins.emptyIntoCollectionId),
      },
    },
    { table: presetWorkflows, overrides: { activeStepGuid: guidOf(presetWorkflows.activeStepGuid) } },
    {
      table: presetWorkflowSteps,
      overrides: {
        workflowId: idOf(presetWorkflows, presetWorkflowSteps.workflowId),
        presetGuid: guidOf(presetWorkflowSteps.presetGuid),
      },
    },
    { table: soundClips, overrides: { storageKey: fileOf(soundClips.storageKey) } },
    { table: soundRules, overrides: { clipId: clipOf(soundRules.clipId) } },
    { table: ledRules, overrides: { soundClipId: clipOf(ledRules.soundClipId) } },
    { table: notificationRules, overrides: { isEnabled: sql`false`, channelId: NOTHING, roleId: NOTHING } },
    { table: importTemplates },
    { table: csvExportTemplates },
    { table: orgEvents },
    { table: lookingForCards },
    { table: orgDailyScanUsage },
    { table: orgInventorySnapshots },
    {
      table: collectionValueSnapshots,
      overrides: { collectionGuid: guidOf(collectionValueSnapshots.collectionGuid) },
    },
    {
      table: shopCatalogs,
      overrides: {
        collectionIds: idsOf(collections, shopCatalogs.collectionIds),
        storageLocationIds: idsOf(storageLocations, shopCatalogs.storageLocationIds),
        shortCode: sql`left(md5(${sandboxOrgId}::text || ':' || s.guid::text), 12)`,
      },
    },
    {
      table: orgSettings,
      overrides: {
        shopPhotoKey: fileOf(orgSettings.shopPhotoKey),
        shopLogoLightKey: fileOf(orgSettings.shopLogoLightKey),
        shopLogoDarkKey: fileOf(orgSettings.shopLogoDarkKey),
        domainShopCatalogId: idOf(shopCatalogs, orgSettings.domainShopCatalogId),
        subdomain: NOTHING,
        leaderboardOptIn: sql`false`,
        discordNotifyOnScan: sql`false`,
        discordGuildId: NOTHING,
        discordLinkCode: NOTHING,
        discordLinkCodeExpiresAt: NOTHING,
        discordScanChannelId: NOTHING,
        discordScanThreadId: NOTHING,
        discordErrorChannelId: NOTHING,
        discordErrorThreadId: NOTHING,
        discordScanRoleId: NOTHING,
        discordErrorRoleId: NOTHING,
        discordTradeChannelId: NOTHING,
        discordTradeRoleId: NOTHING,
      },
    },
    {
      table: fulfilmentOrders,
      overrides: { lines: copiedOrderLinesSql(sandboxOrgId, fulfilmentOrders.lines) },
    },
    {
      table: tradeOffers,
      overrides: {
        collectionId: idOf(collections, tradeOffers.collectionId),
        storageLocationId: idOf(storageLocations, tradeOffers.storageLocationId),
        shopCatalogId: idOf(shopCatalogs, tradeOffers.shopCatalogId),
        fulfilmentOrderId: idOf(fulfilmentOrders, tradeOffers.fulfilmentOrderId),
        guestKeyHash: guestOf(tradeOffers.guestKeyHash),
        wantedCards: cardsOf(tradeOffers.wantedCards),
        counterWantedCards: cardsOf(tradeOffers.counterWantedCards),
        remainingPickScanIds: copiedScanIdsSql(sandboxOrgId, tradeOffers.remainingPickScanIds),
      },
    },
    { table: blockedGuests, overrides: { guestKeyHash: guestOf(blockedGuests.guestKeyHash) } },
    {
      table: cardSales,
      overrides: {
        orderId: idOf(fulfilmentOrders, cardSales.orderId),
        intakeLotId: idOf(intakeLots, cardSales.intakeLotId),
        scanId: guidOf(cardSales.scanId),
      },
    },
    {
      table: accuracyChecks,
      overrides: {
        collectionId: idOf(collections, accuracyChecks.collectionId),
        intakeLotId: idOf(intakeLots, accuracyChecks.intakeLotId),
        samples: cardsOf(accuracyChecks.samples),
      },
    },
  ];
}

export function collectionCardCopy(
  scope: SandboxCopyScope,
  imageKeys: (string | null)[],
  where: SQL,
): OrgRowsCopy {
  const { sandboxOrgId } = scope;
  return {
    table: collectionCards,
    where: sql`${where} AND ${copiedRowIdSql(sandboxOrgId, collections, collectionCards.collectionId)} IS NOT NULL`,
    overrides: {
      collectionId: copiedRowIdSql(sandboxOrgId, collections, collectionCards.collectionId),
      locationId: copiedRowIdSql(sandboxOrgId, storageLocations, collectionCards.locationId),
      scannedByDeviceId: copiedRowIdSql(sandboxOrgId, devices, collectionCards.scannedByDeviceId),
      intakeLotId: copiedRowIdSql(sandboxOrgId, intakeLots, collectionCards.intakeLotId),
      capturedImageKey: sandboxObjectKeySql(scope, imageKeys, collectionCards.capturedImageKey),
      capturedBackImageKey: sandboxObjectKeySql(scope, imageKeys, collectionCards.capturedBackImageKey),
    },
  };
}

export function unmatchedCardCopy(
  scope: SandboxCopyScope,
  imageKeys: (string | null)[],
  where: SQL,
): OrgRowsCopy {
  const { sandboxOrgId } = scope;
  return {
    table: unmatchedCards,
    where: sql`${where} AND ${copiedRowIdSql(sandboxOrgId, collections, unmatchedCards.collectionId)} IS NOT NULL`,
    overrides: {
      collectionId: copiedRowIdSql(sandboxOrgId, collections, unmatchedCards.collectionId),
      scannedByDeviceId: copiedRowIdSql(sandboxOrgId, devices, unmatchedCards.scannedByDeviceId),
      capturedImageKey: sandboxObjectKeySql(scope, imageKeys, unmatchedCards.capturedImageKey),
      capturedBackImageKey: sandboxObjectKeySql(scope, imageKeys, unmatchedCards.capturedBackImageKey),
    },
  };
}

export function tableCopiesNeedingCards({ sandboxOrgId }: SandboxCopyScope): OrgRowsCopy[] {
  const cardIdOf = (column: PgColumn): SQL => copiedRowIdSql(sandboxOrgId, collectionCards, column);
  return [
    {
      table: cardPriceWatches,
      where: sql`${cardIdOf(cardPriceWatches.collectionCardId)} IS NOT NULL`,
      overrides: { collectionCardId: cardIdOf(cardPriceWatches.collectionCardId) },
    },
    {
      table: heldCardPrices,
      where: sql`${cardIdOf(heldCardPrices.collectionCardId)} IS NOT NULL`,
      overrides: { collectionCardId: cardIdOf(heldCardPrices.collectionCardId) },
    },
    {
      table: cardReservations,
      overrides: {
        shopCatalogId: copiedRowIdSql(sandboxOrgId, shopCatalogs, cardReservations.shopCatalogId),
        requestGuid: sandboxGuidSql(sandboxOrgId, sourceColumnSql(cardReservations.requestGuid)),
        collectionCardId: sql`COALESCE(${cardIdOf(cardReservations.collectionCardId)}, -${sourceColumnSql(cardReservations.collectionCardId)})`,
        guestKeyHash: sql`md5(${sandboxOrgId}::text || ':' || ${sourceColumnSql(cardReservations.guestKeyHash)})`,
        fulfilmentOrderId: copiedRowIdSql(sandboxOrgId, fulfilmentOrders, cardReservations.fulfilmentOrderId),
      },
    },
    {
      table: orgProfiles,
      overrides: {
        handle: sql`'sandbox-' || left(md5(${sandboxOrgId}::text), 12)`,
        subdomain: NOTHING,
        isPublished: sql`false`,
        showcaseCollectionCardIds: copiedRowIdsSql(sandboxOrgId, collectionCards, orgProfiles.showcaseCollectionCardIds),
        shopCatalogIds: copiedRowIdsSql(sandboxOrgId, shopCatalogs, orgProfiles.shopCatalogIds),
        domainShopCatalogId: copiedRowIdSql(sandboxOrgId, shopCatalogs, orgProfiles.domainShopCatalogId),
      },
    },
  ];
}
