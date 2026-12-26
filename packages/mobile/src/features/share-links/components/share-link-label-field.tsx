import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { SHARE_LINK_LABEL_MAX_LENGTH } from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { TextField } from "@/components/ui/text-field";
import { useShareLinkLabelsEnabled } from "@/features/share-links/api/use-share-link-labels-enabled";
import { SPACING } from "@/lib/constants/theme";
import type { ShareLinkLabelFieldProps } from "@/lib/interfaces/share-links";

export function ShareLinkLabelField({ value, onChange }: ShareLinkLabelFieldProps) {
  const { t } = useTranslation();
  if (!useShareLinkLabelsEnabled()) return null;
  return (
    <View style={{ gap: SPACING.xs }}>
      <TextField
        label={t("shareLink.labelLabel")}
        value={value}
        onChangeText={onChange}
        placeholder={t("shareLink.labelPlaceholder")}
        maxLength={SHARE_LINK_LABEL_MAX_LENGTH}
        autoCapitalize="sentences"
        returnKeyType="done"
      />
      <AppText size="xs" tone="secondary">
        {t("shareLink.labelDescription")}
      </AppText>
    </View>
  );
}
