import type { OrgEvent, OrgEventFormValues, OrgEventInput } from "@magic-vault/shared";
import type { Control } from "react-hook-form";

export interface OrgEventKindFieldsProps {
  control: Control<OrgEventFormValues, unknown, OrgEventInput>;
}

export interface OrgEventEditorProps {
  eventGuid: string | null;
  day: string | null;
}

export interface OrgEventsCalendarProps {
  events: OrgEvent[];
  today: string;
  selectedDay: string;
  onSelectDay: (day: string) => void;
}

export interface OrgEventsSettingsProps {
  canEdit: boolean;
  isProfilePublished: boolean;
}
