import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";
import { useOrgSubdomain } from "@/features/org-profile/api/use-org-subdomain";
import type { OrgProfileSubdomainEditorProps } from "@/lib/interfaces/org-profile";
import { ORG_SUBDOMAIN_MAX_LENGTH } from "@magic-vault/shared";
import { IconLoader2 } from "@tabler/icons-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function OrgProfileSubdomainEditor({ domains }: OrgProfileSubdomainEditorProps) {
  const { t } = useTranslation("org-profile");
  const inputId = useId();
  const descriptionId = useId();
  const subdomain = useOrgSubdomain(domains);
  const error = subdomain.form.formState.errors.subdomain;
  const isDisabled = !domains.canEdit || subdomain.isSaving;

  return (
    <form
      noValidate
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        subdomain.save();
      }}
    >
      <Field data-invalid={!!error}>
        <FieldLabel htmlFor={inputId}>{t("domains.subdomain.label")}</FieldLabel>
        <div className="flex flex-col gap-1.5 md:flex-row">
          <InputGroup className="md:w-96">
            <InputGroupInput
              id={inputId}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              maxLength={ORG_SUBDOMAIN_MAX_LENGTH}
              aria-invalid={!!error}
              aria-describedby={descriptionId}
              disabled={isDisabled}
              {...subdomain.form.register("subdomain")}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupText>.{domains.subdomainRootHostname}</InputGroupText>
            </InputGroupAddon>
          </InputGroup>
          {domains.canEdit && subdomain.isDirty && (
            <Button type="submit" disabled={subdomain.isSaving}>
              {subdomain.isSaving && <IconLoader2 className="animate-spin motion-reduce:animate-none" />}
              {t("domains.subdomain.save")}
            </Button>
          )}
        </div>
        <FieldError errors={[error]} />
        <FieldDescription id={descriptionId}>{t("domains.subdomain.description")}</FieldDescription>
      </Field>
    </form>
  );
}
