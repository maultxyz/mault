import { zodResolver } from "@hookform/resolvers/zod";
import {
  GUEST_REPORT_DETAILS_MAX_LENGTH,
  GUEST_REPORT_REASONS,
  guestReportFormSchema,
  type GuestReportFormValues,
} from "@magic-vault/shared";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { SectionHeader } from "@/components/ui/section-header";
import { Sheet } from "@/components/ui/sheet";
import { TextField } from "@/components/ui/text-field";
import { useGuestReport } from "@/features/guest-moderation/api/guest-moderation";
import { GUEST_REPORT_DEFAULT_VALUES } from "@/lib/constants/guest-moderation";
import { SPACING } from "@/lib/constants/theme";
import { translateFormErrorMessage } from "@/lib/form-validation";
import type { GuestReportSheetProps } from "@/lib/interfaces/guest-moderation";

export function GuestReportSheet({ target, guestName, onClose }: GuestReportSheetProps) {
  const { t } = useTranslation();
  const report = useGuestReport();
  const form = useForm<GuestReportFormValues>({
    resolver: zodResolver(guestReportFormSchema),
    defaultValues: GUEST_REPORT_DEFAULT_VALUES,
  });
  const reason = form.watch("reason");
  const visible = target !== null;

  const { reset: resetForm } = form;
  const { reset: resetReport } = report;
  useEffect(() => {
    if (!visible) return;
    resetForm(GUEST_REPORT_DEFAULT_VALUES);
    resetReport();
  }, [visible, resetForm, resetReport]);

  const submit = form.handleSubmit((values) => {
    if (target) report.mutate({ target, report: values }, { onSuccess: onClose });
  });

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t("guestModeration.reportTitle", { name: guestName })}
      description={t("guestModeration.reportDescription")}
      footer={
        <Button
          size="lg"
          icon="flag"
          label={t("guestModeration.sendReport")}
          loading={report.isPending}
          onPress={() => void submit()}
        />
      }
    >
      <View style={{ gap: SPACING.md }}>
        {report.isError ? <Callout tone="destructive" title={t("guestModeration.reportFailed")} /> : null}
        <View style={{ gap: SPACING.sm }}>
          <SectionHeader title={t("guestModeration.reasonLabel")} />
          <ListGroup>
            {GUEST_REPORT_REASONS.map((value) => (
              <ListRow
                key={value}
                title={t(`guestModeration.reasons.${value}`)}
                selected={reason === value}
                onPress={() => form.setValue("reason", value, { shouldDirty: true })}
              />
            ))}
          </ListGroup>
        </View>
        <Controller
          control={form.control}
          name="details"
          render={({ field, fieldState }) => (
            <TextField
              label={t("guestModeration.detailsLabel")}
              placeholder={t("guestModeration.detailsPlaceholder")}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={translateFormErrorMessage(t, fieldState.error?.message)}
              maxLength={GUEST_REPORT_DETAILS_MAX_LENGTH}
              multiline
            />
          )}
        />
      </View>
    </Sheet>
  );
}
