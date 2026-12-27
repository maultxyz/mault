import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import type { OrgEventRowProps } from "@/lib/interfaces/org-events";
import { formatOrgEventDateRange, formatOrgEventTimeRange } from "@magic-vault/shared";
import { IconPencil, IconTrash } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function OrgEventRow({ event, canEdit, isFinished, onEdit, onDelete }: OrgEventRowProps) {
  const { t, i18n } = useTranslation("org-profile");
  const { details: eventDetails } = event;
  const details = [
    t(`events.kinds.${event.kind}`),
    formatOrgEventDateRange(event, i18n.language),
    formatOrgEventTimeRange(event, i18n.language) ?? t("events.allDay"),
    event.repeats !== "none" && t(`events.repeats.${event.repeats}`),
    eventDetails.format,
    eventDetails.entryFee,
    eventDetails.booth,
    event.location,
  ].filter(Boolean);

  return (
    <li className="flex items-center gap-3 px-3 py-2">
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-sm font-medium">
          <span className="truncate">{event.title}</span>
          {isFinished && <Badge variant="secondary">{t("events.finished")}</Badge>}
        </p>
        <p className="text-xs text-foreground/70">{details.join(" · ")}</p>
      </div>
      {canEdit && (
        <ButtonGroup className="shrink-0">
          <Button
            size="icon"
            variant="outline"
            aria-label={t("events.editNamed", { name: event.title })}
            onClick={() => onEdit(event)}
          >
            <IconPencil />
          </Button>
          <Button
            size="icon"
            variant="destructive"
            aria-label={t("events.deleteNamed", { name: event.title })}
            onClick={() => onDelete(event)}
          >
            <IconTrash />
          </Button>
        </ButtonGroup>
      )}
    </li>
  );
}
