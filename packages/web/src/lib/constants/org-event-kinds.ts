import type { OrgEventKind } from "@magic-vault/shared";
import {
  IconArrowsExchange,
  IconBuildingStore,
  IconCalendarEvent,
  IconCards,
  IconCash,
  IconListNumbers,
  IconSchool,
  IconSparkles,
  IconTag,
  IconTrophy,
  type Icon,
} from "@tabler/icons-react";

export const ORG_EVENT_KIND_ICONS: Record<OrgEventKind, Icon> = {
  tournament: IconTrophy,
  prerelease: IconSparkles,
  league: IconListNumbers,
  casualPlay: IconCards,
  learnToPlay: IconSchool,
  tradeNight: IconArrowsExchange,
  convention: IconBuildingStore,
  buyingDay: IconCash,
  sale: IconTag,
  other: IconCalendarEvent,
};
