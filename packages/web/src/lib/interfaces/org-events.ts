import type {
  OrgEvent,
  OrgEventFormValues,
  OrgEventInput,
  OrgEventOccurrence,
} from "@magic-vault/shared";
import type { ReactNode } from "react";
import type { UseFormReturn } from "react-hook-form";

export interface OrgEventRowProps {
  event: OrgEvent;
  canEdit: boolean;
  isFinished: boolean;
  onEdit: (event: OrgEvent) => void;
  onDelete: (event: OrgEvent) => void;
}

export interface OrgEventDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  event: OrgEvent | null;
  day: string | null;
  onDelete: (event: OrgEvent) => void;
}

export interface OrgEventKindFieldsProps {
  form: UseFormReturn<OrgEventFormValues, unknown, OrgEventInput>;
  formId: string;
}

export interface OrgEventsCalendarProps {
  events: OrgEvent[];
  canEdit: boolean;
  canAdd: boolean;
  onAdd: (day: string) => void;
  onEdit: (event: OrgEvent) => void;
  onDelete: (event: OrgEvent) => void;
}

export interface OrgEventsDayCellProps {
  day: string;
  isToday: boolean;
  now: Date;
  occurrences: OrgEventOccurrence[];
  canEdit: boolean;
  onAdd: (day: string) => void;
  onEdit: (event: OrgEvent) => void;
}

export interface EventsDayButtonProps {
  day: string;
  count: number;
  isToday: boolean;
  isSelected: boolean;
  onPress: () => void;
}

export interface EventsMonthProps {
  month: string;
  today: string;
  onMonthChange: (monthsToAdd: number) => void;
  canGoBack?: boolean;
  canGoForward?: boolean;
  toolbar?: ReactNode;
  cellClassName?: string;
  renderDay: (day: string) => ReactNode;
}

export interface PublicEventsProps {
  events: OrgEvent[];
}

export interface PublicEventsMonthProps {
  month: string;
  today: string;
  occurrences: OrgEventOccurrence[];
  selectedDay: string | null;
  onSelectDay: (day: string | null) => void;
  canGoBack: boolean;
  canGoForward: boolean;
  onMonthChange: (monthsToAdd: number) => void;
}

export interface PublicEventItemProps {
  occurrence: OrgEventOccurrence;
}
