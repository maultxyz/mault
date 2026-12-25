import { Callout } from "@/components/callout";
import { ResponsiveSegmented } from "@/components/responsive-segmented";
import {
  Field,
  FieldContent,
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
import { Switch } from "@/components/ui/switch";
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
} from "@magic-vault/shared";
import { useId } from "react";
import { Controller, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function ShareLinkForm({ formId, form, onSubmit, canHideStats }: ShareLinkFormProps) {
  const { t } = useTranslation("common");
  const expirySelectId = useId();
  const expiryHoursSelectId = useId();
  const showPricesId = useId();
  const showPricesDescriptionId = useId();
  const showsScansId = useId();
  const showsScansDescriptionId = useId();
  const canChooseScanVisibility = useFeatureFlag("shareLinkScanVisibility");
  const showsStatsId = useId();
  const showsStatsDescriptionId = useId();
  const canChooseStatsVisibility = useFeatureFlag("shareLinkStatsVisibility") && canHideStats;
  const requireGuestContactId = useId();
  const requireGuestContactDescriptionId = useId();
  const requireGuestAccountId = useId();
  const requireGuestAccountDescriptionId = useId();
  const purpose = useWatch({ control: form.control, name: "purpose" });
  const labelId = useId();
  const showsLabelField = useFeatureFlag("shareLinkLabels");
  const canCreatePublicLinks = useFeatureFlag("publicShareLinks");
  const isPublicId = useId();
  const isPublicDescriptionId = useId();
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

  return (
    <form
      id={formId}
      onSubmit={form.handleSubmit(onSubmit)}
      className="flex flex-col gap-4 md:gap-2"
    >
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
              value={field.value}
              onChange={field.onChange}
              items={[
                { key: "view", label: t("shareLink.monitorType") },
                { key: "trade", label: t("shareLink.tradeType") },
              ]}
            />
            <FieldDescription>
              {field.value === "trade"
                ? t("shareLink.tradeTypeDescription")
                : t("shareLink.monitorTypeDescription")}
            </FieldDescription>
          </Field>
        )}
      />
      {isFixedLengthLink && (purpose !== "trade" || !hasHourChoices) && (
        <Callout variant="info">
          {purpose === "trade"
            ? t("shareLink.tradeLengthNote", {
                duration: durationLabel(hourOptions[0]),
              })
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
              )}
        </Callout>
      )}
      {isFixedLengthLink && hasHourChoices && (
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
      {!isFixedLengthLink && (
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
      {showsLabelField && (
        <Field>
          <FieldLabel htmlFor={labelId}>{t("shareLink.labelLabel")}</FieldLabel>
          <Input
            id={labelId}
            placeholder={t("shareLink.labelPlaceholder")}
            maxLength={SHARE_LINK_LABEL_MAX_LENGTH}
            {...form.register("label")}
          />
          <FieldDescription>{t("shareLink.labelDescription")}</FieldDescription>
        </Field>
      )}
      <Controller
        name="showPrices"
        control={form.control}
        render={({ field }) => (
          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel htmlFor={showPricesId}>
                {t("shareLink.showPrices")}
              </FieldLabel>
              <FieldDescription id={showPricesDescriptionId}>
                {t("shareLink.showPricesDescription")}
              </FieldDescription>
            </FieldContent>
            <Switch
              id={showPricesId}
              aria-describedby={showPricesDescriptionId}
              checked={field.value}
              onCheckedChange={field.onChange}
            />
          </Field>
        )}
      />
      {canChooseStatsVisibility && (
        <Controller
          name="showsStats"
          control={form.control}
          render={({ field }) => (
            <Field orientation="horizontal">
              <FieldContent>
                <FieldLabel htmlFor={showsStatsId}>{t("shareLink.showStats")}</FieldLabel>
                <FieldDescription id={showsStatsDescriptionId}>
                  {t("shareLink.showStatsDescription")}
                </FieldDescription>
              </FieldContent>
              <Switch
                id={showsStatsId}
                aria-describedby={showsStatsDescriptionId}
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            </Field>
          )}
        />
      )}
      {canChooseScanVisibility && (
        <Controller
          name="showsScans"
          control={form.control}
          render={({ field }) => (
            <Field orientation="horizontal">
              <FieldContent>
                <FieldLabel htmlFor={showsScansId}>{t("shareLink.showScans")}</FieldLabel>
                <FieldDescription id={showsScansDescriptionId}>
                  {t("shareLink.showScansDescription")}
                </FieldDescription>
              </FieldContent>
              <Switch
                id={showsScansId}
                aria-describedby={showsScansDescriptionId}
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            </Field>
          )}
        />
      )}
      {canCreatePublicLinks && (
        <Controller
          name="isPublic"
          control={form.control}
          render={({ field }) => (
            <Field orientation="horizontal">
              <FieldContent>
                <FieldLabel htmlFor={isPublicId}>{t("shareLink.publicLink")}</FieldLabel>
                <FieldDescription id={isPublicDescriptionId}>
                  {t("shareLink.publicLinkDescription")}
                </FieldDescription>
              </FieldContent>
              <Switch
                id={isPublicId}
                aria-describedby={isPublicDescriptionId}
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            </Field>
          )}
        />
      )}
      {purpose === "trade" && (
        <Controller
          name="requireGuestContact"
          control={form.control}
          render={({ field }) => (
            <Field orientation="horizontal">
              <FieldContent>
                <FieldLabel htmlFor={requireGuestContactId}>
                  {t("shareLink.requireGuestContact")}
                </FieldLabel>
                <FieldDescription id={requireGuestContactDescriptionId}>
                  {t("shareLink.requireGuestContactDescription")}
                </FieldDescription>
              </FieldContent>
              <Switch
                id={requireGuestContactId}
                aria-describedby={requireGuestContactDescriptionId}
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            </Field>
          )}
        />
      )}
      {purpose === "trade" && (
        <Controller
          name="requireGuestAccount"
          control={form.control}
          render={({ field }) => (
            <Field orientation="horizontal">
              <FieldContent>
                <FieldLabel htmlFor={requireGuestAccountId}>
                  {t("shareLink.requireGuestAccount")}
                </FieldLabel>
                <FieldDescription id={requireGuestAccountDescriptionId}>
                  {t("shareLink.requireGuestAccountDescription")}
                </FieldDescription>
              </FieldContent>
              <Switch
                id={requireGuestAccountId}
                aria-describedby={requireGuestAccountDescriptionId}
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            </Field>
          )}
        />
      )}
    </form>
  );
}
