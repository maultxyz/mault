import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useGuestReport } from "@/features/guest-moderation/api/guest-moderation";
import { GUEST_REPORT_DEFAULT_VALUES } from "@/lib/constants/guest-moderation";
import type { GuestReportDialogProps } from "@/lib/interfaces/guest-moderation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  GUEST_REPORT_DETAILS_MAX_LENGTH,
  GUEST_REPORT_REASONS,
  guestReportFormSchema,
  type GuestReportFormValues,
  type GuestReportReason,
} from "@magic-vault/shared";
import { IconLoader2 } from "@tabler/icons-react";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function GuestReportDialog({ target, guestName, open, onOpenChange }: GuestReportDialogProps) {
  const { t } = useTranslation("common");
  const report = useGuestReport();
  const form = useForm<GuestReportFormValues>({
    resolver: zodResolver(guestReportFormSchema),
    defaultValues: GUEST_REPORT_DEFAULT_VALUES,
  });

  useEffect(() => {
    if (open) form.reset(GUEST_REPORT_DEFAULT_VALUES);
  }, [open, form]);

  const submit = (values: GuestReportFormValues) =>
    report.mutateAsync({ target, report: values }).then(() => onOpenChange(false), () => undefined);

  return (
    <Dialog drawerOnMobile={false} open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("guestModeration.reportTitle", { name: guestName })}</DialogTitle>
          <DialogDescription>{t("guestModeration.reportDescription")}</DialogDescription>
        </DialogHeader>
        <form id="guest-report-form" className="flex flex-col gap-4 md:gap-2" onSubmit={form.handleSubmit(submit)}>
          <Controller
            control={form.control}
            name="reason"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid || undefined}>
                <FieldLabel htmlFor="guest-report-reason">{t("guestModeration.reasonLabel")}</FieldLabel>
                <Select
                  value={field.value}
                  onValueChange={(value) => field.onChange(value as GuestReportReason)}
                >
                  <SelectTrigger id="guest-report-reason">
                    <SelectValue>{t(`guestModeration.reasons.${field.value}`)}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {GUEST_REPORT_REASONS.map((reason) => (
                      <SelectItem key={reason} value={reason}>
                        {t(`guestModeration.reasons.${reason}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          <Controller
            control={form.control}
            name="details"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid || undefined}>
                <FieldLabel htmlFor="guest-report-details">{t("guestModeration.detailsLabel")}</FieldLabel>
                <Textarea
                  {...field}
                  id="guest-report-details"
                  rows={4}
                  maxLength={GUEST_REPORT_DETAILS_MAX_LENGTH}
                  placeholder={t("guestModeration.detailsPlaceholder")}
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("actions.cancel")}
          </Button>
          <Button type="submit" form="guest-report-form" disabled={report.isPending}>
            {report.isPending && <IconLoader2 className="animate-spin motion-reduce:animate-none" />}
            {t("guestModeration.sendReport")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
