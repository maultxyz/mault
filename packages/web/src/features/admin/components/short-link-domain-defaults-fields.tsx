import { SettingsSection } from "@/components/settings-section";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ShortLinkDomainDefaultsFieldsProps } from "@/lib/interfaces/admin";
import {
  resolveShortLinkBaseUrl,
  SHORT_LINK_DOMAIN_USES,
  shortLinkDomainName,
} from "@magic-vault/shared";
import { IconRestore } from "@tabler/icons-react";
import { useId } from "react";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function ShortLinkDomainDefaultsFields({
  form,
  shortLinkBaseUrls,
  onRestoreDefaults,
}: ShortLinkDomainDefaultsFieldsProps) {
  const { t } = useTranslation("admin");
  const idPrefix = useId();

  return (
    <SettingsSection
      heading={t("shortLinkDomains.heading")}
      description={t("shortLinkDomains.description")}
      action={
        <Button type="button" variant="outline" onClick={onRestoreDefaults}>
          <IconRestore />
          {t("appSettings.restoreDefaults")}
        </Button>
      }
    >
      {SHORT_LINK_DOMAIN_USES.map((use) => {
        const selectId = `${idPrefix}-${use}`;
        const descriptionId = `${selectId}-hint`;
        return (
          <Controller
            key={use}
            control={form.control}
            name={`shortLinkDomains.${use}`}
            render={({ field }) => {
              const selectedBaseUrl = resolveShortLinkBaseUrl(shortLinkBaseUrls, field.value) ?? "";
              return (
                <Field>
                  <FieldLabel htmlFor={selectId}>{t(`shortLinkDomains.uses.${use}.label`)}</FieldLabel>
                  <Select value={selectedBaseUrl} onValueChange={field.onChange}>
                    <SelectTrigger id={selectId} aria-describedby={descriptionId}>
                      <SelectValue>{shortLinkDomainName(selectedBaseUrl)}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {shortLinkBaseUrls.map((baseUrl) => (
                        <SelectItem key={baseUrl} value={baseUrl}>
                          {shortLinkDomainName(baseUrl)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldDescription id={descriptionId}>
                    {t(`shortLinkDomains.uses.${use}.description`)}
                  </FieldDescription>
                </Field>
              );
            }}
          />
        );
      })}
    </SettingsSection>
  );
}
