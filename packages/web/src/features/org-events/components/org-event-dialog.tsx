import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useOrg } from "@/features/companies/api/use-organization";
import { orgEventsQueryOptions, saveOrgEvent } from "@/features/org-events/api/org-events";
import { OrgEventKindFields } from "@/features/org-events/components/org-event-kind-fields";
import { timeZonePlace } from "@/features/org-events/lib/event-format";
import { ORG_EVENT_KIND_ICONS } from "@/lib/constants/org-event-kinds";
import type { OrgEventDialogProps } from "@/lib/interfaces/org-events";
import { toast } from "@/lib/toast";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ORG_EVENT_DESCRIPTION_MAX_LENGTH,
  ORG_EVENT_LOCATION_MAX_LENGTH,
  ORG_EVENT_KINDS,
  ORG_EVENT_REPEATS,
  ORG_EVENT_TITLE_MAX_LENGTH,
  deviceTimeZone,
  hasOrgEventField,
  orgEventFormSchema,
  orgEventToFormValues,
  timeZoneClock,
  type OrgEvent,
  type OrgEventFormValues,
  type OrgEventInput,
  type OrgEventKind,
  type OrgEventRepeats,
} from "@magic-vault/shared";
import { IconTrash } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useId } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";

function formValuesFor(event: OrgEvent | null, day: string | null): OrgEventFormValues {
  const timeZone = deviceTimeZone();
  return orgEventToFormValues(event, {
    day: day ?? timeZoneClock(timeZone, new Date()).day,
    timeZone,
  });
}

export function OrgEventDialog({ open, onOpenChange, event, day, onDelete }: OrgEventDialogProps) {
  const { t } = useTranslation("org-profile");
  const { activeOrg } = useOrg();
  const queryClient = useQueryClient();
  const formId = useId();
  const timesHintId = useId();
  const id = (name: string) => `${formId}-${name}`;
  const form = useForm<OrgEventFormValues, unknown, OrgEventInput>({
    resolver: zodResolver(orgEventFormSchema),
    defaultValues: formValuesFor(event, day),
  });
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = form;
  const kind = useWatch({ control, name: "kind" });
  const endsOn = useWatch({ control, name: "endsOn" });
  const repeats = useWatch({ control, name: "repeats" });
  const startsOn = useWatch({ control, name: "startsOn" });
  const timeZone = useWatch({ control, name: "timeZone" });

  const allowsSeveralDays = hasOrgEventField(kind, "endsOn");
  const lastsSeveralDays = allowsSeveralDays && endsOn > startsOn;

  useEffect(() => {
    if (open) reset(formValuesFor(event, day));
  }, [open, event, day, reset]);

  const save = useMutation({
    mutationFn: (input: OrgEventInput) => saveOrgEvent(event?.guid ?? null, input),
    onSuccess: (result) => {
      if (!result.success || !result.data) {
        toast.error(result.message || t("events.saveFailed"));
        return;
      }
      queryClient.setQueryData(orgEventsQueryOptions(activeOrg?.id).queryKey, result.data);
      toast.success(t("events.saved"));
      onOpenChange(false);
    },
    onError: () => toast.error(t("events.saveFailed")),
  });

  return (
    <Dialog drawerOnMobile={false} open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <form
          noValidate
          onSubmit={handleSubmit((input) => save.mutate(input))}
          className="flex flex-col gap-4"
        >
          <DialogHeader>
            <DialogTitle>{t(event ? "events.editTitle" : "events.addTitle")}</DialogTitle>
            <DialogDescription>
              {t(
                event && event.repeats !== "none"
                  ? "events.seriesDescription"
                  : "events.dialogDescription",
              )}
            </DialogDescription>
          </DialogHeader>
          <Field>
            <Label id={id("kind")}>{t("events.kindLabel")}</Label>
            <Controller
              control={control}
              name="kind"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={(value) => field.onChange(value as OrgEventKind)}
                >
                  <SelectTrigger aria-labelledby={id("kind")} className="w-full">
                    <SelectValue>{t(`events.kinds.${field.value}`)}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {ORG_EVENT_KINDS.map((option) => {
                      const KindIcon = ORG_EVENT_KIND_ICONS[option];
                      return (
                        <SelectItem key={option} value={option}>
                          <KindIcon aria-hidden />
                          {t(`events.kinds.${option}`)}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>
          <Field data-invalid={!!errors.title}>
            <Label htmlFor={id("title")}>{t("events.titleLabel")}</Label>
            <Input
              id={id("title")}
              autoFocus
              maxLength={ORG_EVENT_TITLE_MAX_LENGTH}
              placeholder={t(
                kind === "convention"
                  ? "events.conventionTitlePlaceholder"
                  : "events.titlePlaceholder",
              )}
              {...register("title")}
            />
            <FieldError errors={[errors.title]} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field data-invalid={!!errors.startsOn}>
              <Label htmlFor={id("day")}>{t("events.dayLabel")}</Label>
              <Input id={id("day")} type="date" {...register("startsOn")} />
              <FieldError errors={[errors.startsOn]} />
            </Field>
            {allowsSeveralDays && (
              <Field data-invalid={!!errors.endsOn}>
                <Label htmlFor={id("last-day")}>{t("events.lastDayLabel")}</Label>
                <Input
                  id={id("last-day")}
                  type="date"
                  min={startsOn || undefined}
                  {...register("endsOn")}
                />
                <FieldError errors={[errors.endsOn]} />
              </Field>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field data-invalid={!!errors.startTime}>
              <Label htmlFor={id("start")}>{t("events.startLabel")}</Label>
              <Input
                id={id("start")}
                type="time"
                aria-describedby={timesHintId}
                {...register("startTime")}
              />
              <FieldError errors={[errors.startTime]} />
            </Field>
            <Field data-invalid={!!errors.endTime}>
              <Label htmlFor={id("end")}>{t("events.endLabel")}</Label>
              <Input
                id={id("end")}
                type="time"
                aria-describedby={timesHintId}
                {...register("endTime")}
              />
              <FieldError errors={[errors.endTime]} />
            </Field>
          </div>
          <p id={timesHintId} className="-mt-2 text-xs text-foreground/70">
            {t(lastsSeveralDays ? "events.dailyTimesHint" : "events.timesHint", {
              place: timeZonePlace(timeZone),
            })}
          </p>
          {!lastsSeveralDays && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field>
                <Label id={id("repeats")}>{t("events.repeatsLabel")}</Label>
                <Controller
                  control={control}
                  name="repeats"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(value) => field.onChange(value as OrgEventRepeats)}
                    >
                      <SelectTrigger aria-labelledby={id("repeats")} className="w-full">
                        <SelectValue>{t(`events.repeats.${field.value}`)}</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {ORG_EVENT_REPEATS.map((option) => (
                          <SelectItem key={option} value={option}>
                            {t(`events.repeats.${option}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </Field>
              {repeats !== "none" && (
                <Field data-invalid={!!errors.repeatsUntil}>
                  <Label htmlFor={id("until")}>{t("events.repeatsUntilLabel")}</Label>
                  <Input
                    id={id("until")}
                    type="date"
                    min={startsOn || undefined}
                    {...register("repeatsUntil")}
                  />
                  <FieldError errors={[errors.repeatsUntil]} />
                </Field>
              )}
            </div>
          )}
          <OrgEventKindFields form={form} formId={formId} />
          <Field data-invalid={!!errors.location}>
            <Label htmlFor={id("location")}>{t("events.locationLabel")}</Label>
            <Input
              id={id("location")}
              maxLength={ORG_EVENT_LOCATION_MAX_LENGTH}
              placeholder={
                kind === "convention" ? t("events.conventionLocationPlaceholder") : undefined
              }
              {...register("location")}
            />
            <FieldError errors={[errors.location]} />
          </Field>
          <Field data-invalid={!!errors.url}>
            <Label htmlFor={id("url")}>{t("events.urlLabel")}</Label>
            <Input
              id={id("url")}
              type="url"
              inputMode="url"
              placeholder={t("events.urlPlaceholder")}
              {...register("url")}
            />
            <FieldError errors={[errors.url]} />
          </Field>
          <Field data-invalid={!!errors.description}>
            <Label htmlFor={id("description")}>{t("events.descriptionLabel")}</Label>
            <Textarea
              id={id("description")}
              maxLength={ORG_EVENT_DESCRIPTION_MAX_LENGTH}
              placeholder={t("events.descriptionPlaceholder")}
              {...register("description")}
            />
            <FieldError errors={[errors.description]} />
          </Field>
          <DialogFooter>
            {event && (
              <Button
                type="button"
                variant="destructive"
                className="sm:mr-auto"
                onClick={() => {
                  onOpenChange(false);
                  onDelete(event);
                }}
              >
                <IconTrash />
                {t("events.delete")}
              </Button>
            )}
            <DialogClose render={<Button type="button" variant="outline" />}>
              {t("events.cancel")}
            </DialogClose>
            <Button type="submit" disabled={save.isPending}>
              {t("events.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
