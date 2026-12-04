import type { FeatureGuideGroup } from "@/lib/interfaces/feature-guides";
import {
  IconApi,
  IconArchive,
  IconArrowsShuffle,
  IconArrowsSort,
  IconArrowsSplit2,
  IconBellRinging,
  IconBooks,
  IconBrandDiscord,
  IconBroadcast,
  IconBuildingStore,
  IconCash,
  IconChartBar,
  IconCoin,
  IconCpu,
  IconFilter,
  IconLanguage,
  IconLayoutGrid,
  IconListCheck,
  IconListSearch,
  IconLock,
  IconPackages,
  IconPlugConnected,
  IconScan,
  IconSortAZ,
  IconTextRecognition,
  IconTruckDelivery,
  IconUsers,
  IconVolume,
  IconWand,
} from "@tabler/icons-react";

export const FEATURE_GUIDE_GROUPS: FeatureGuideGroup[] = [
  {
    key: "sorting",
    icon: IconArrowsSort,
    guides: [
      { key: "recognition", icon: IconScan },
      { key: "ocr", icon: IconTextRecognition },
      { key: "rules", icon: IconFilter },
      { key: "autoAssign", icon: IconWand },
      { key: "alphabet", icon: IconSortAZ },
      { key: "chaos", icon: IconArrowsShuffle, planFeature: "chaosSort" },
      { key: "repack", icon: IconPackages, planFeature: "repacks" },
      { key: "pickList", icon: IconListCheck },
      { key: "overflow", icon: IconArrowsSplit2 },
    ],
  },
  {
    key: "collection",
    icon: IconBooks,
    guides: [
      { key: "storage", icon: IconArchive, planFeature: "storage" },
      { key: "insights", icon: IconChartBar, paidExtraFeature: "businessTools" },
      { key: "pricing", icon: IconCoin, paidExtraFeature: "businessTools" },
      { key: "languages", icon: IconLanguage },
    ],
  },
  {
    key: "stores",
    icon: IconBuildingStore,
    guides: [
      { key: "intake", icon: IconCash, planFeature: "businessTools" },
      { key: "picks", icon: IconTruckDelivery, planFeature: "businessTools" },
      { key: "accuracy", icon: IconListSearch, planFeature: "businessTools" },
      { key: "staff", icon: IconUsers, planFeature: "businessTools" },
      { key: "permissions", icon: IconLock, planFeature: "businessTools" },
      { key: "api", icon: IconApi, planFeature: "apiAccess" },
      { key: "fleet", icon: IconBellRinging, planFeature: "fleetHealth" },
    ],
  },
  {
    key: "setup",
    icon: IconPlugConnected,
    guides: [
      { key: "hardware", icon: IconCpu },
      { key: "stations", icon: IconLayoutGrid, planLimit: "connectedSorters" },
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
