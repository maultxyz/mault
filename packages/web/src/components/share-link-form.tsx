import { ResponsiveSegmented } from "@/components/responsive-segmented";
import { ShareLinkOptionSwitch } from "@/components/share-link-option-switch";
import { ShortLinkDomainField } from "@/components/short-link-domain-field";
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useShareLinkLengths } from "@/features/share-links/api/use-share-link-lengths";
import type { ShareLinkFormProps } from "@/lib/interfaces/share-links";
import {
  chosenShareLinkHours,
  HOURS_PER_DAY,
  longestMonitorLinkExpiryDays,
  longestShareLinkHours,
  SHARE_LINK_LABEL_MAX_LENGTH,
  shareLinkDurationOfHours,
  shareLinkHourOptions,
  shortLinkDomainUseOf,
} from "@magic-vault/shared";
import { useId } from "react";
import { Controller, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function ShareLinkForm({
  formId,
  form,
  onSubmit,
  canHideStats,
  isEditing = false,
}: ShareLinkFormProps) {
  const { t } = useTranslation("common");
  const expirySelectId = useId();
  const expiryHoursSelectId = useId();
  const canChooseScanVisibility = useFeatureFlag("shareLinkScanVisibility");
  const canChooseStatsVisibility = useFeatureFlag("shareLinkStatsVisibility") && canHideStats;
  const purpose = useWatch({ control: form.control, name: "purpose" });
  const labelId = useId();
  const labelDescriptionId = useId();
  const optionsHeadingId = useId();
  const showsLabelField = useFeatureFlag("shareLinkLabels");
  const canCreatePublicLinks = useFeatureFlag("publicShareLinks") && !isEditing;
  const { lengths, allowsLongShareLinks } = useShareLinkLengths();
  const isFixedLengthLink = purpose === "trade" || !allowsLongShareLinks;
  const hourOptions = shareLinkHourOptions(lengths, purpose);
  const hasHourChoices = hourOptions.length > 1;
  const expiryLabel = (days: number) =>
    t("shareLink.expiryOption", { count: days });
  const durationLabel = (hours: number) => {
    const duration = shareLinkDurationOfHours(hours);
    return duration.unit === "days"
      ? t("shareLink.durationDays", { count: duration.count })
      : t("shareLink.durationHours", { count: duration.count });
  };

  const lengthNote =
    isFixedLengthLink && (purpose !== "trade" || !hasHourChoices)
      ? purpose === "trade"
        ? t("shareLink.tradeLengthNote", { duration: durationLabel(hourOptions[0]) })
        : t(
            hasHourChoices
              ? "shareLink.monitorShortLengthChoicesNote"
              : "shareLink.monitorShortLengthNote",
            {
              duration: durationLabel(longestShareLinkHours(hourOptions)),
              longestDuration: durationLabel(
                longestMonitorLinkExpiryDays(lengths.monitorLinkExpiryDays) * HOURS_PER_DAY,
              ),
            },
          )
      : null;

  return (
    <form
      id={formId}
      onSubmit={form.handleSubmit(onSubmit)}
      className="flex flex-col gap-4"
    >
      {!isEditing && (
        <Controller
          name="purpose"
          control={form.control}
          render={({ field }) => (
            <Field>
              <p className="text-control font-medium" aria-hidden>
                {t("shareLink.typeLabel")}
              </p>
              <ResponsiveSegmented
                label={t("shareLink.typeLabel")}
                className="w-full *:flex-1"
                value={field.value}
                onChange={field.onChange}
                items={[
                  { key: "view", label: t("shareLink.monitorType") },
                  { key: "trade", label: t("shareLink.tradeType") },
                ]}
              />
              <FieldDescription className="text-foreground/70">
                {field.value === "trade"
                  ? t("shareLink.tradeTypeDescription")
                  : t("shareLink.monitorTypeDescription")}
              </FieldDescription>
            </Field>
          )}
        />
      )}
      {showsLabelField && (
        <Field>
          <FieldLabel htmlFor={labelId}>{t("shareLink.labelLabel")}</FieldLabel>
          <Input
            id={labelId}
            aria-describedby={labelDescriptionId}
            placeholder={t("shareLink.labelPlaceholder")}
            maxLength={SHARE_LINK_LABEL_MAX_LENGTH}
            {...form.register("label")}
          />
          <FieldDescription id={labelDescriptionId} className="text-foreground/70">
            {t("shareLink.labelDescription")}
          </FieldDescription>
        </Field>
      )}
      <div className="flex flex-col gap-4 empty:hidden md:flex-row md:gap-3">
        {!isEditing && isFixedLengthLink && hasHourChoices && (
          <Controller
            name="expiresInHours"
            control={form.control}
            render={({ field }) => {
              const chosenHours = chosenShareLinkHours(
                hourOptions,
                field.value ? Number(field.value) : null,
              );
              return (
                <Field>
                  <FieldLabel htmlFor={expiryHoursSelectId}>
                    {t("shareLink.expiryLabel")}
                  </FieldLabel>
                  <Select value={String(chosenHours)} onValueChange={field.onChange}>
                    <SelectTrigger id={expiryHoursSelectId}>
                      <SelectValue>{durationLabel(chosenHours)}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {hourOptions.map((hours) => (
                        <SelectItem key={hours} value={String(hours)}>
                          {durationLabel(hours)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              );
            }}
          />
        )}
        {!isEditing && !isFixedLengthLink && (
          <Controller
            name="expiresInDays"
            control={form.control}
            render={({ field }) => (
              <Field>
                <FieldLabel htmlFor={expirySelectId}>
                  {t("shareLink.expiryLabel")}
                </FieldLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id={expirySelectId}>
                    <SelectValue>{expiryLabel(Number(field.value))}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {lengths.monitorLinkExpiryDays.map((days) => (
                      <SelectItem key={days} value={String(days)}>
                        {expiryLabel(days)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            )}
          />
        )}
        <Controller
          name="shortDomain"
          control={form.control}
          render={({ field }) => (
            <ShortLinkDomainField
              use={shortLinkDomainUseOf(purpose)}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
      </div>
      {!isEditing && lengthNote && <p className="text-xs text-foreground/70">{lengthNote}</p>}
      <section aria-labelledby={optionsHeadingId} className="flex flex-col gap-1.5">
        <h3 id={optionsHeadingId} className="text-control font-medium">
          {t("shareLink.optionsLabel")}
        </h3>
        <div className="flex flex-col divide-y divide-border rounded-lg bg-foreground/6">
          <ShareLinkOptionSwitch
            control={form.control}
            name="showPrices"
            label={t("shareLink.showPrices")}
            description={t("shareLink.showPricesDescription")}
          />
          {canChooseStatsVisibility && (
            <ShareLinkOptionSwitch
              control={form.control}
              name="showsStats"
              label={t("shareLink.showStats")}
              description={t("shareLink.showStatsDescription")}
            />
          )}
          {canChooseScanVisibility && (
            <ShareLinkOptionSwitch
              control={form.control}
              name="showsScans"
              label={t("shareLink.showScans")}
              description={t("shareLink.showScansDescription")}
            />
          )}
          {purpose === "trade" && (
            <ShareLinkOptionSwitch
              control={form.control}
              name="requireGuestContact"
              label={t("shareLink.requireGuestContact")}
              description={t("shareLink.requireGuestContactDescription")}
            />
          )}
          {purpose === "trade" && (
            <ShareLinkOptionSwitch
              control={form.control}
              name="requireGuestAccount"
              label={t("shareLink.requireGuestAccount")}
              description={t("shareLink.requireGuestAccountDescription")}
            />
          )}
          {canCreatePublicLinks && (
            <ShareLinkOptionSwitch
              control={form.control}
              name="isPublic"
              label={t("shareLink.publicLink")}
              description={t("shareLink.publicLinkDescription")}
            />
          )}
        </div>
      </section>
    </form>
  );
}
