import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { resolveShortLinkBaseUrl, shortLinkDomainName } from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { SectionHeader } from "@/components/ui/section-header";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useShortLinkDomains } from "@/features/share-links/api/use-short-link-domains";
import { SPACING } from "@/lib/constants/theme";
import type { ShortLinkDomainFieldProps } from "@/lib/interfaces/share-links";

export function ShortLinkDomainField({ use, value, onChange }: ShortLinkDomainFieldProps) {
  const { t } = useTranslation();
  const domains = useShortLinkDomains();
  if (!domains) return null;
  const selectedBaseUrl = resolveShortLinkBaseUrl(domains.baseUrls, value, domains.defaults[use]);
  if (!selectedBaseUrl) return null;
  return (
    <View style={{ gap: SPACING.sm }}>
      <SectionHeader title={t("shareLink.shortDomainLabel")} />
      <SegmentedControl
        options={domains.baseUrls.map((baseUrl) => ({ value: baseUrl, label: shortLinkDomainName(baseUrl) }))}
        value={selectedBaseUrl}
        onChange={onChange}
      />
      <AppText size="xs" tone="secondary">
        {t("shareLink.shortDomainDescription")}
      </AppText>
    </View>
  );
}
