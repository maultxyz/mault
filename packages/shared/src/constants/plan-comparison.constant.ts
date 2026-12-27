import type { PlanComparisonGroup } from "../interfaces/plan-comparison.interface";

export const PLAN_COMPARISON_GROUPS: readonly PlanComparisonGroup[] = [
  {
    key: "scanning",
    rows: [
      { key: "dailyScans", planLimit: "dailyScans" },
      { key: "connectedSorters", planLimit: "connectedSorters" },
      { key: "games" },
      { key: "recognition" },
      { key: "phoneScanning" },
      { key: "desktopApp" },
      { key: "fullResolutionScanPhotos", planFeature: "fullResolutionScanPhotos" },
    ],
  },
  {
    key: "sorting",
    rows: [
      { key: "sortingRules" },
      { key: "alphabetSort" },
      { key: "deckPull" },
      { key: "controlCards" },
      { key: "sortByGame", releaseFlags: ["gameSortCollections"] },
      { key: "repacks", planFeature: "repacks" },
      { key: "chaosSort", planFeature: "chaosSort" },
      { key: "orderSort", planFeature: "orderSort" },
    ],
  },
  {
    key: "collection",
    rows: [
      { key: "collections", planLimit: "collections" },
      { key: "marketPrices" },
      { key: "collectionStats" },
      { key: "reviewQueue" },
      { key: "reviewAutoCheck", planFeature: "reviewAutoCheck" },
      { key: "bulkMoveRules", releaseFlags: ["bulkMoveRules"] },
      { key: "importExport" },
      { key: "exportRules", releaseFlags: ["exportRules"] },
      { key: "customCsvExports", planFeature: "customCsvExports" },
      { key: "scanPhotoZips", planFeature: "scanPhotoZips" },
    ],
  },
  {
    key: "storage",
    rows: [
      { key: "storageLocations", planFeature: "storage" },
      { key: "storageFill", planFeature: "storage" },
      { key: "storagePlanBins", planFeature: "storage", releaseFlags: ["storagePlanBins"] },
      { key: "storageSearch", planFeature: "storage" },
      { key: "storageLabels", planFeature: "storage" },
      { key: "storageLinks", planFeature: "storage" },
    ],
  },
  {
    key: "sharing",
    rows: [
      { key: "viewLinks" },
      { key: "longShareLinks", planFeature: "longShareLinks" },
      { key: "tradeLinks" },
      { key: "tradeCounterOffers", releaseFlags: ["tradeCounterOffers"] },
      { key: "inPersonTrades" },
      { key: "lookingForList", releaseFlags: ["lookingForList"] },
      { key: "profilePage" },
      { key: "shopSubdomain", releaseFlags: ["orgDomains"] },
      { key: "customDomain", planFeature: "businessTools", releaseFlags: ["orgDomains"] },
    ],
  },
  {
    key: "alerts",
    rows: [
      { key: "customSounds", planFeature: "customSounds" },
      { key: "soundRules", planLimit: "soundRules" },
      { key: "ledRules", planLimit: "ledRules" },
      { key: "discordPosts" },
      { key: "discordBot" },
      { key: "notificationRules", planLimit: "notificationRules" },
      { key: "pushNotifications", releaseFlags: ["pushNotifications"] },
      { key: "fleetHealth", planFeature: "fleetHealth" },
    ],
  },
  {
    key: "buying",
    rows: [
      { key: "buylistOffers", planFeature: "businessTools" },
      { key: "storeCredit", planFeature: "businessTools" },
      { key: "purchaseReceipts", planFeature: "businessTools" },
      { key: "costTracking", planFeature: "businessTools" },
    ],
  },
  {
    key: "selling",
    rows: [
      { key: "pricingRules", planFeature: "businessTools" },
      { key: "nightlyRepricing", planFeature: "businessTools" },
      { key: "priceWarnings", planFeature: "businessTools", releaseFlags: ["priceWarnings"] },
      {
        key: "priceApprovals",
        planFeature: "businessTools",
        releaseFlags: ["pricingPipeline", "priceWarnings", "priceChangeApprovals"],
      },
      { key: "priceLabels", planFeature: "businessTools" },
      { key: "orderPicks", planFeature: "businessTools" },
      { key: "packingSlips", planFeature: "businessTools" },
      { key: "tradePicks", planFeature: "businessTools", releaseFlags: ["tradePicks"] },
      { key: "reservations", planFeature: "businessTools" },
      { key: "shopCatalogs", planFeature: "businessTools" },
      { key: "kioskCatalogs", planFeature: "businessTools", releaseFlags: ["kioskCatalogs"] },
      {
        key: "catalogTradeOffers",
        planFeature: "businessTools",
        releaseFlags: ["catalogTradeOffers"],
      },
      { key: "privateInventory", planFeature: "businessTools", releaseFlags: ["privateInventory"] },
    ],
  },
  {
    key: "marketplaces",
    rows: [
      {
        key: "marketplaceOverview",
        planFeature: "businessTools",
        releaseFlags: ["marketplaceListings", "businessWorkflow"],
      },
      {
        key: "marketplaceListings",
        planFeature: "businessTools",
        releaseFlags: ["marketplaceListings"],
      },
      {
        key: "marketplacePriceUpdates",
        planFeature: "businessTools",
        releaseFlags: ["marketplaceListings", "marketplacePriceUpdates"],
      },
      {
        key: "marketplacePricing",
        planFeature: "businessTools",
        releaseFlags: ["pricingPipeline", "marketplacePriceUpdates", "marketplacePricing"],
      },
      {
        key: "marketplaceSync",
        planFeature: "businessTools",
        releaseFlags: ["marketplaceListings", "marketplaceSync"],
      },
      {
        key: "manapoolSync",
        planFeature: "businessTools",
        releaseFlags: ["marketplaceListings", "manapoolSync"],
      },
    ],
  },
  {
    key: "reports",
    rows: [
      { key: "salesReport", planFeature: "businessTools" },
      { key: "profitReports", planFeature: "businessTools" },
      { key: "valueHistory", planFeature: "businessTools" },
      { key: "salesChannels", planFeature: "businessTools", releaseFlags: ["salesChannels"] },
      { key: "spotChecks", planFeature: "businessTools" },
      { key: "staffReport", planFeature: "businessTools" },
    ],
  },
  {
    key: "team",
    rows: [
      { key: "organizations", planLimit: "organizations" },
      { key: "membersPerOrg", planLimit: "membersPerOrg" },
      { key: "memberRoles" },
      { key: "staffPermissions", planFeature: "businessTools" },
      { key: "apiKeys", planFeature: "apiAccess" },
      { key: "webhooks", planFeature: "apiAccess" },
    ],
  },
];
