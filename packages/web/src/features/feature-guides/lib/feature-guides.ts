import type { FeatureGuideGroup } from "@/lib/interfaces/feature-guides";
import {
  IconApi,
  IconArchive,
  IconArrowsExchange,
  IconArrowsShuffle,
  IconArrowsSort,
  IconBellRinging,
  IconBooks,
  IconBrandDiscord,
  IconBroadcast,
  IconBuildingStore,
  IconCamera,
  IconCards,
  IconCash,
  IconChartBar,
  IconCoin,
  IconCpu,
  IconDeviceDesktop,
  IconDeviceMobile,
  IconFileImport,
  IconFilter,
  IconLayoutGrid,
  IconListCheck,
  IconPackages,
  IconQrcode,
  IconScan,
  IconShoppingBag,
  IconTruckDelivery,
  IconUsersGroup,
  IconVolume,
} from "@tabler/icons-react";

export const FEATURE_GUIDE_GROUPS: FeatureGuideGroup[] = [
  {
    key: "sorting",
    icon: IconArrowsSort,
    guides: [
      { key: "recognition", icon: IconScan },
      { key: "rules", icon: IconFilter },
      { key: "chaos", icon: IconArrowsShuffle, planFeature: "chaosSort" },
      { key: "repack", icon: IconPackages, planFeature: "repacks" },
      { key: "pickList", icon: IconListCheck },
      { key: "controlCards", icon: IconQrcode },
    ],
  },
  {
    key: "scanning",
    icon: IconCamera,
    guides: [
      { key: "games", icon: IconCards },
      { key: "hardware", icon: IconCpu },
      { key: "phoneScanning", icon: IconDeviceMobile },
      { key: "stations", icon: IconLayoutGrid, planLimit: "connectedSorters" },
      { key: "desktopApp", icon: IconDeviceDesktop },
    ],
  },
  {
    key: "collection",
    icon: IconBooks,
    guides: [
      { key: "storage", icon: IconArchive, planFeature: "storage" },
      { key: "pricing", icon: IconCoin, paidExtraFeature: "businessTools" },
      { key: "insights", icon: IconChartBar, paidExtraFeature: "businessTools" },
      { key: "importExport", icon: IconFileImport },
    ],
  },
  {
    key: "stores",
    icon: IconBuildingStore,
    guides: [
      { key: "intake", icon: IconCash, planFeature: "businessTools" },
      { key: "picks", icon: IconTruckDelivery, planFeature: "businessTools" },
      { key: "shopCatalogs", icon: IconShoppingBag, planFeature: "businessTools" },
      { key: "api", icon: IconApi, planFeature: "apiAccess" },
      { key: "fleet", icon: IconBellRinging, planFeature: "fleetHealth" },
    ],
  },
  {
    key: "sharing",
    icon: IconUsersGroup,
    guides: [
      { key: "trades", icon: IconArrowsExchange },
      { key: "monitor", icon: IconBroadcast, paidExtraFeature: "longShareLinks" },
      { key: "discord", icon: IconBrandDiscord, planLimit: "notificationRules" },
      {
        key: "sounds",
        icon: IconVolume,
        planFeature: "customSounds",
        planLimit: "soundRules",
      },
    ],
  },
];

export const FEATURE_GUIDE_KEYS: readonly string[] = FEATURE_GUIDE_GROUPS.flatMap(
  (group) => group.guides.map((guide) => guide.key),
);
