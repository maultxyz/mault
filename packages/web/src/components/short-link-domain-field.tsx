import { Field, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useShortLinkDomains } from "@/features/share-links/api/use-short-link-domains";
import type { ShortLinkDomainFieldProps } from "@/lib/interfaces/share-links";
import { resolveShortLinkBaseUrl, shortLinkDomainName } from "@magic-vault/shared";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function ShortLinkDomainField({ use, value, onChange }: ShortLinkDomainFieldProps) {
  const { t } = useTranslation("common");
  const selectId = useId();
  const domains = useShortLinkDomains();
  if (!domains) return null;
  const selectedBaseUrl = resolveShortLinkBaseUrl(domains.baseUrls, value, domains.defaults[use]);
  if (!selectedBaseUrl) return null;

  return (
    <Field>
      <FieldLabel htmlFor={selectId}>{t("shareLink.shortDomainLabel")}</FieldLabel>
      <Select value={selectedBaseUrl} onValueChange={onChange}>
        <SelectTrigger id={selectId}>
          <SelectValue>{shortLinkDomainName(selectedBaseUrl)}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {domains.baseUrls.map((baseUrl) => (
            <SelectItem key={baseUrl} value={baseUrl}>
              {shortLinkDomainName(baseUrl)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}
