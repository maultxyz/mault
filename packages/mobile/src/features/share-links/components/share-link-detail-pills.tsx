import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Pill } from "@/components/ui/pill";
import { shareLinkIcon, shareLinkPurposeTitle } from "@/features/share-links/lib/share-link-title";
import { SPACING } from "@/lib/constants/theme";
import type { ShareLinkDetailPillsProps } from "@/lib/interfaces/share-links";

export function ShareLinkDetailPills({ link }: ShareLinkDetailPillsProps) {
  const { t } = useTranslation();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: SPACING.xs }}>
      <Pill icon={shareLinkIcon(link)} label={shareLinkPurposeTitle(t, link)} />
      <Pill label={link.showsPrices ? t("shareLinks.pricesShown") : t("shareLinks.pricesHidden")} />
      {link.showsStats === false ? <Pill label={t("shareLinks.statsHidden")} /> : null}
      <Pill label={link.showsScans === false ? t("shareLinks.scansHidden") : t("shareLinks.scansShown")} />
      {link.isPublic ? <Pill tone="info" label={t("shareLink.publicLink")} /> : null}
    </View>
  );
}
