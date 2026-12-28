import { isCalendarDay } from "@magic-vault/shared";
import { Redirect, useLocalSearchParams } from "expo-router";
import { usePublicEventsEnabled } from "@/features/org-events/api/use-public-events-enabled";
import { OrgEventEditor } from "@/features/org-events/components/org-event-editor";

export default function OrgEventScreen() {
  const { guid, day } = useLocalSearchParams<{ guid?: string; day?: string }>();
  const isEnabled = usePublicEventsEnabled();
  if (!isEnabled) return <Redirect href="/settings" />;
  return <OrgEventEditor eventGuid={guid ?? null} day={day && isCalendarDay(day) ? day : null} />;
}
