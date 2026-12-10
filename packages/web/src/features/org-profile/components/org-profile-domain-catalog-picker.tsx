import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useOrgStorefrontCatalog } from "@/features/org-profile/api/use-org-storefront-catalog";
import { ORG_STOREFRONT_CATALOG_PROFILE_VALUE } from "@/lib/constants/org-domains";
import type { OrgProfileDomainCatalogPickerProps } from "@/lib/interfaces/org-profile";
import { IconLoader2 } from "@tabler/icons-react";
import { useId } from "react";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function OrgProfileDomainCatalogPicker({ domains }: OrgProfileDomainCatalogPickerProps) {
  const { t } = useTranslation("org-profile");
  const triggerId = useId();
  const descriptionId = useId();
  const catalog = useOrgStorefrontCatalog(domains);
  const hasChoices = domains.storefrontCatalogChoices.length > 0;
  const isDisabled = !domains.canEdit || !hasChoices || catalog.isSaving;

  return (
    <form
      noValidate
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        catalog.save();
      }}
    >
      <Controller
        control={catalog.control}
        name="shopCatalogGuid"
        render={({ field }) => {
          const selectedName = domains.storefrontCatalogChoices.find(
            (choice) => choice.guid === field.value,
          )?.name;
          return (
            <Field>
              <FieldLabel htmlFor={triggerId}>{t("domains.catalog.label")}</FieldLabel>
              <Select
                value={field.value || ORG_STOREFRONT_CATALOG_PROFILE_VALUE}
                disabled={isDisabled}
                onValueChange={(value) =>
                  field.onChange(
                    !value || value === ORG_STOREFRONT_CATALOG_PROFILE_VALUE ? "" : value,
                  )
                }
              >
                <SelectTrigger
                  id={triggerId}
                  className="w-full md:w-80"
                  aria-describedby={descriptionId}
                >
                  <SelectValue>{selectedName ?? t("domains.catalog.profileOption")}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ORG_STOREFRONT_CATALOG_PROFILE_VALUE}>
                    {t("domains.catalog.profileOption")}
                  </SelectItem>
                  {domains.storefrontCatalogChoices.map((choice) => (
                    <SelectItem key={choice.guid} value={choice.guid}>
                      {choice.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldDescription id={descriptionId}>
                {hasChoices ? t("domains.catalog.description") : t("domains.catalog.noPublicCatalogs")}
              </FieldDescription>
            </Field>
          );
        }}
      />
      {domains.canEdit && catalog.isDirty && (
        <div>
          <Button type="submit" disabled={catalog.isSaving}>
            {catalog.isSaving && <IconLoader2 className="animate-spin motion-reduce:animate-none" />}
            {t("domains.catalog.save")}
          </Button>
        </div>
      )}
    </form>
  );
}
