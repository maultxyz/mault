import { Callout } from "@/components/callout";
import { DeleteDialog } from "@/components/delete-dialog";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { SettingsSection } from "@/components/settings-section";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useOrg } from "@/features/companies/api/use-organization";
import { deleteOrgEvent, orgEventsQueryOptions } from "@/features/org-events/api/org-events";
import { OrgEventDialog } from "@/features/org-events/components/org-event-dialog";
import { OrgEventsCalendar } from "@/features/org-events/components/org-events-calendar";
import { orgProfileSettingsQueryOptions } from "@/features/org-profile/api/org-profile";
import { toast } from "@/lib/toast";
import { ORG_EVENTS_MAX, type OrgEvent } from "@magic-vault/shared";
import { IconPlus } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function OrgEventsSettings() {
  const { t } = useTranslation("org-profile");
  const { activeOrg } = useOrg();
  const queryClient = useQueryClient();
  const eventsOptions = orgEventsQueryOptions(activeOrg?.id);
  const events = useQuery(eventsOptions);
  const profile = useQuery(orgProfileSettingsQueryOptions(activeOrg?.id));
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editing, setEditing] = useState<OrgEvent | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<OrgEvent | null>(null);
  const [newEventDay, setNewEventDay] = useState<string | null>(null);

  const remove = useMutation({
    mutationFn: deleteOrgEvent,
    onSuccess: (result) => {
      if (!result.success || !result.data) {
        toast.error(result.message || t("events.deleteFailed"));
        return;
      }
      queryClient.setQueryData(eventsOptions.queryKey, result.data);
      toast.success(t("events.deleted"));
    },
    onError: () => toast.error(t("events.deleteFailed")),
  });

  if ((events.isError && !events.data) || (profile.isError && !profile.data)) {
    return (
      <LoadErrorCallout
        message={t("events.loadFailed")}
        onRetry={() => {
          void events.refetch();
          void profile.refetch();
        }}
      />
    );
  }
  if (!events.data || !profile.data) {
    return (
      <SettingsSection heading={t("events.heading")} description={t("events.description")}>
        <Skeleton className="h-96 md:h-144" />
      </SettingsSection>
    );
  }

  const { canEdit } = profile.data;
  const canAdd = events.data.length < ORG_EVENTS_MAX;
  const openDialog = (event: OrgEvent | null, day: string | null = null) => {
    setEditing(event);
    setNewEventDay(day);
    setIsDialogOpen(true);
  };

  return (
    <>
      <SettingsSection
        heading={t("events.heading")}
        description={t(canEdit ? "events.calendarDescription" : "events.description")}
        action={
          canEdit && (
            <Button onClick={() => openDialog(null)} disabled={!canAdd}>
              <IconPlus />
              {t("events.add")}
            </Button>
          )
        }
      >
        {!profile.data.profile?.isPublished && <Callout>{t("events.notPublished")}</Callout>}
        <OrgEventsCalendar
          events={events.data}
          canEdit={canEdit}
          canAdd={canAdd}
          onAdd={(day) => {
            if (canAdd) openDialog(null, day);
            else toast.error(t("events.limitReached", { max: ORG_EVENTS_MAX }));
          }}
          onEdit={(event) => openDialog(event)}
          onDelete={setDeleteTarget}
        />
      </SettingsSection>
      <DeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={t("events.deleteTitle")}
        description={t("events.deleteDescription", { name: deleteTarget?.title })}
        onConfirm={() => {
          if (deleteTarget) remove.mutate(deleteTarget.guid);
        }}
      />
      <OrgEventDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        event={editing}
        day={newEventDay}
        onDelete={setDeleteTarget}
      />
    </>
  );
}
