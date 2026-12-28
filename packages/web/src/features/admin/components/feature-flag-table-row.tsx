import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TableCell, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { daysSinceRolloutChange } from "@/features/admin/lib/feature-flag-age";
import type { FeatureFlagTableRowProps } from "@/lib/interfaces/admin";
import { cn } from "@/lib/utils";
import { FEATURE_FLAG_ROLLOUTS } from "@magic-vault/shared";
import { IconChevronRight } from "@tabler/icons-react";
import { useId, useState } from "react";
import { Controller, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function FeatureFlagTableRow({
  flagKey,
  form,
  rolloutChangedAt,
  now,
  canEdit,
}: FeatureFlagTableRowProps) {
  const { t } = useTranslation("admin");
  const [isExpanded, setIsExpanded] = useState(false);
  const detailsId = useId();
  const organizationsId = useId();
  const organizationsHintId = useId();
  const flag = useWatch({ control: form.control, name: `flags.${flagKey}` });
  const rollout = flag?.rollout ?? "off";
  const name = t(`featureFlags.flags.${flagKey}.name`);
  const description = t(`featureFlags.flags.${flagKey}.description`);
  const days = daysSinceRolloutChange(rolloutChangedAt, flagKey, now);
  const unchangedFor =
    days === null
      ? t("featureFlags.unchangedFor.untracked")
      : days === 0
        ? t("featureFlags.unchangedFor.today")
        : t("featureFlags.unchangedFor.days", { count: days });
  const showsOrganizations = rollout === "organizations";
  const organizationIds = (flag?.organizationIdsText ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <>
      <TableRow className={cn((isExpanded || showsOrganizations) && "border-b-0")}>
        <TableCell className="w-full max-w-0">
          <button
            type="button"
            aria-expanded={isExpanded}
            aria-controls={isExpanded ? detailsId : undefined}
            onClick={() => setIsExpanded((expanded) => !expanded)}
            className="flex w-full min-w-0 items-center gap-2 rounded-sm py-0.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <IconChevronRight
              aria-hidden
              className={cn(
                "size-4 shrink-0 text-foreground/70 transition-transform motion-reduce:transition-none",
                isExpanded && "rotate-90",
              )}
            />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="flex min-w-0 items-baseline gap-2">
                <span className="truncate text-sm font-medium">{name}</span>
                <span className="truncate font-mono text-foreground/70 max-md:hidden">{flagKey}</span>
              </span>
              {!isExpanded && <span className="truncate text-foreground/70">{description}</span>}
            </span>
          </button>
        </TableCell>
        <TableCell>
          {canEdit ? (
            <Controller
              control={form.control}
              name={`flags.${flagKey}.rollout`}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger
                    className="w-40"
                    aria-label={t("featureFlags.rolloutLabel", { name })}
                  >
                    <SelectValue>{t(`featureFlags.rollouts.${field.value}`)}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {FEATURE_FLAG_ROLLOUTS.map((option) => (
                      <SelectItem key={option} value={option}>
                        {t(`featureFlags.rollouts.${option}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          ) : (
            t(`featureFlags.rollouts.${rollout}`)
          )}
        </TableCell>
        <TableCell className="text-right text-foreground/70 tabular-nums max-md:hidden">
          {unchangedFor}
        </TableCell>
      </TableRow>
      {(isExpanded || showsOrganizations) && (
        <TableRow className="hover:bg-transparent">
          <TableCell colSpan={3} className="pb-3 pl-8 whitespace-normal">
            <div className="flex max-w-3xl flex-col gap-2">
              {isExpanded && (
                <div id={detailsId} className="flex flex-col gap-1 text-foreground/70">
                  <p className="text-sm">{description}</p>
                  <p>{t(`featureFlags.rolloutHints.${rollout}`)}</p>
                  <p className="font-mono break-all md:hidden">{flagKey}</p>
                  <p className="md:hidden">
                    {t("featureFlags.columns.unchangedFor")}: {unchangedFor}
                  </p>
                </div>
              )}
              {showsOrganizations && canEdit && (
                <Field>
                  <FieldLabel htmlFor={organizationsId}>{t("featureFlags.organizations.label")}</FieldLabel>
                  <Textarea
                    id={organizationsId}
                    rows={3}
                    className="max-w-xl font-mono"
                    aria-describedby={organizationsHintId}
                    {...form.register(`flags.${flagKey}.organizationIdsText`)}
                  />
                  <FieldDescription id={organizationsHintId}>
                    {t("featureFlags.organizations.description")}
                  </FieldDescription>
                </Field>
              )}
              {showsOrganizations && !canEdit && (
                <div className="flex flex-col gap-1">
                  <p className="font-medium">{t("featureFlags.organizations.label")}</p>
                  {organizationIds.length > 0 ? (
                    <ul className="flex flex-col gap-0.5 font-mono">
                      {organizationIds.map((organizationId) => (
                        <li key={organizationId}>{organizationId}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-foreground/70">{t("featureFlags.organizations.none")}</p>
                  )}
                </div>
              )}
            </div>
          </TableCell>
        </TableRow>
      )}
    </>
  );
}
