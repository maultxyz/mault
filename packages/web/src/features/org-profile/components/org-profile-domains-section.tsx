import { Callout } from "@/components/callout";
import { SettingsSection } from "@/components/settings-section";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useOrg } from "@/features/companies/api/use-organization";
import { orgDomainSettingsQueryOptions } from "@/features/org-profile/api/org-profile";
import { useOrgCustomDomain } from "@/features/org-profile/api/use-org-custom-domain";
import { OrgProfileSubdomainEditor } from "@/features/org-profile/components/org-profile-subdomain-editor";
import { OrgProfileDomainCatalogPicker } from "@/features/org-profile/components/org-profile-domain-catalog-picker";
import { OrgProfileCustomDomainDetails } from "@/features/org-profile/components/org-profile-custom-domain-details";
import { OrgProfileDomainUrlRow } from "@/features/org-profile/components/org-profile-domain-url-row";
import type { OrgProfileDomainsSectionProps } from "@/lib/interfaces/org-profile";
import { ORG_CUSTOM_DOMAIN_MAX_LENGTH } from "@magic-vault/shared";
import { IconLoader2, IconPlus } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function OrgProfileDomainsSection() {
  const { activeOrg } = useOrg();
  const { data: domains } = useQuery(orgDomainSettingsQueryOptions(activeOrg?.id));
  if (!domains) return null;
  return <OrgProfileDomainsSettings domains={domains} />;
}

function OrgProfileDomainsSettings({ domains }: OrgProfileDomainsSectionProps) {
  const { t } = useTranslation("org-profile");
  const canEdit = domains.canEdit;
  const hostnameId = useId();
  const hostnameNoteId = useId();
  const customDomain = useOrgCustomDomain();
  const hostnameError = customDomain.form.formState.errors.hostname;
  const isProfileLive = !!domains.subdomainUrl;

  return (
    <SettingsSection heading={t("domains.heading")} description={t("domains.description")}>
      {domains.isPlanLocked ? (
        <Callout variant="info">{t("domains.planLocked")}</Callout>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-medium">{t("domains.subdomain.heading")}</h3>
            {domains.subdomainUrl ? (
              <OrgProfileDomainUrlRow url={domains.subdomainUrl} showsActions />
            ) : (
              <p className="text-sm text-foreground/70">{t("domains.subdomain.notPublished")}</p>
            )}
            <OrgProfileSubdomainEditor domains={domains} />
          </div>
          <OrgProfileDomainCatalogPicker domains={domains} />
          {domains.customDomainsAvailable && (
            <div className="flex flex-col gap-2">
              <h3 className="text-sm font-medium">{t("domains.custom.heading")}</h3>
              {domains.customDomains.length > 0 && (
                <ul className="flex flex-col gap-4">
                  {domains.customDomains.map((connected) => (
                    <li key={connected.guid}>
                      <OrgProfileCustomDomainDetails
                        customDomain={connected}
                        canEdit={canEdit}
                        onCheck={customDomain.check}
                        isChecking={customDomain.checkingGuid === connected.guid}
                        onRemove={customDomain.remove}
                        isRemoving={customDomain.removingGuid === connected.guid}
                      />
                    </li>
                  ))}
                </ul>
              )}
              {domains.customDomains.length >= domains.maxCustomDomains ? (
                <p className="text-sm text-foreground/70">
                  {t("domains.custom.limitNote", { max: domains.maxCustomDomains })}
                </p>
              ) : (
                <form
                  noValidate
                  className="flex flex-col gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    customDomain.add();
                  }}
                >
                  <Field data-invalid={!!hostnameError}>
                    <FieldLabel htmlFor={hostnameId}>{t("domains.custom.label")}</FieldLabel>
                    <div className="flex flex-col gap-1.5 md:flex-row">
                      <Input
                        id={hostnameId}
                        placeholder={t("domains.custom.placeholder")}
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        inputMode="url"
                        maxLength={ORG_CUSTOM_DOMAIN_MAX_LENGTH}
                        aria-invalid={!!hostnameError}
                        aria-describedby={hostnameNoteId}
                        disabled={!canEdit || !isProfileLive || customDomain.isAdding}
                        {...customDomain.form.register("hostname")}
                      />
                      <Button
                        type="submit"
                        disabled={!canEdit || !isProfileLive || customDomain.isAdding}
                      >
                        {customDomain.isAdding ? (
                          <IconLoader2 className="animate-spin motion-reduce:animate-none" />
                        ) : (
                          <IconPlus />
                        )}
                        {t("domains.custom.add")}
                      </Button>
                    </div>
                    <FieldError errors={[hostnameError]} />
                    <FieldDescription id={hostnameNoteId}>
                      {isProfileLive
                        ? t("domains.custom.description", { max: domains.maxCustomDomains })
                        : t("domains.custom.publishFirst")}
                    </FieldDescription>
                  </Field>
                </form>
              )}
            </div>
          )}
        </>
      )}
    </SettingsSection>
  );
}
