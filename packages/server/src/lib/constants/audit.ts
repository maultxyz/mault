export const AUDIT_ENTITY_TYPES = [
  "organization",
  "collection",
  "storageLocation",
  "collectionCard",
  "feederConfig",
  "moduleConfig",
  "binHeight",
  "binRoute",
  "binSet",
  "ledRule",
  "csvExportTemplate",
  "orgEvent",
  "foilColorShiftCalibration",
  "orgProfile",
  "fulfilmentOrder",
  "cardReservation",
  "intakeLot",
] as const;

export const ORG_CUSTOM_DOMAIN_AUDIT_ACTIONS = {
  added: "orgProfile.customDomainAdded",
  removed: "orgProfile.customDomainRemoved",
  storefrontCatalogChanged: "orgProfile.storefrontCatalogChanged",
  subdomainChanged: "orgProfile.subdomainChanged",
} as const;

export const AUDIT_ACTOR_KINDS = ["user", "automatic", "customer", "apiKey", "piHost", "unknown"] as const;

export const CARD_AUDIT_ACTION_PREFIX = "card.";

export const AUDIT_LOG_INSERT_CHUNK_SIZE = 1000;

export const CARD_SELL_PRICE_CHANGED_ACTION = "card.sellPriceChanged";

export const REMOVED_CARD_AUDIT_ACTIONS = {
  removed: "removedCard.kept",
  leftIntake: "removedCard.leftIntake",
  detached: "removedCard.detached",
  restored: "removedCard.restored",
} as const;

export const AUDIT_ACTIONS_READ_BY_OTHER_FEATURES: readonly string[] = [
  CARD_SELL_PRICE_CHANGED_ACTION,
  "catalog.updated",
  "order.sortPresetCreated",
  "order.sorterPickCreated",
  ...Object.values(REMOVED_CARD_AUDIT_ACTIONS),
];

export const SHARE_LINK_AUDIT_ACTIONS = {
  created: "shareLink.created",
  updated: "shareLink.updated",
  revoked: "shareLink.revoked",
} as const;

export const CARD_SHARE_LINK_AUDIT_ACTIONS = {
  created: "card.shareLinkCreated",
  revoked: "card.shareLinkRevoked",
} as const;

export const CONFIG_AUDIT_ACTIONS = {
  feederConfig: { updated: "feederConfig.updated", reverted: "feederConfig.reverted" },
  moduleConfig: { updated: "moduleConfig.updated", reverted: "moduleConfig.reverted" },
  binHeight: { updated: "binHeight.updated", reverted: "binHeight.reverted" },
  binRoute: { updated: "binRoute.updated", reverted: "binRoute.reverted" },
  binSet: { saved: "binSet.saved" },
  ledRule: {
    created: "ledRule.created",
    updated: "ledRule.updated",
    deleted: "ledRule.deleted",
    reordered: "ledRule.reordered",
  },
  csvExportTemplate: {
    created: "csvExportTemplate.created",
    updated: "csvExportTemplate.updated",
    deleted: "csvExportTemplate.deleted",
  },
  orgEvent: {
    created: "orgEvent.created",
    updated: "orgEvent.updated",
    deleted: "orgEvent.deleted",
  },
  foilColorShiftCalibration: {
    cardAdded: "foilColorShiftCalibration.cardAdded",
    cardRemoved: "foilColorShiftCalibration.cardRemoved",
    cardRestored: "foilColorShiftCalibration.cardRestored",
    cleared: "foilColorShiftCalibration.cleared",
  },
} as const;

export const CONFIG_HISTORY_LIMITS = {
  feederConfig: 20,
  moduleConfig: 30,
  binHeight: 30,
  binRoute: 30,
  binSet: 20,
} as const;
