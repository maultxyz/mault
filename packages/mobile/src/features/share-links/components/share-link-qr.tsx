import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { QrCode } from "@/components/ui/qr-code";
import { usePanelWidth } from "@/hooks/use-panel-width";
import { QR_CODE_MAX_SIZE } from "@/lib/constants/share-links";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import type { ShareLinkQrProps } from "@/lib/interfaces/share-links";

export function ShareLinkQr({ url }: ShareLinkQrProps) {
  const { t } = useTranslation();
  const panelWidth = usePanelWidth();
  return (
    <View style={{ alignItems: "center", gap: SPACING.xs }}>
      <QrCode
        value={url}
        size={Math.min(panelWidth - SCREEN_GUTTER * 4, QR_CODE_MAX_SIZE)}
        accessibilityLabel={t("shareLink.qrLabel")}
      />
      <AppText size="xs" tone="secondary">
        {t("shareLink.qrHint")}
      </AppText>
    </View>
  );
}
