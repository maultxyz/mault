import * as Linking from "expo-linking";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { WEB_PRIVACY_POLICY_PATH, WEB_TERMS_OF_USE_PATH } from "@/lib/constants/auth";
import { WEB_URL } from "@/lib/constants/config";
import { SPACING } from "@/lib/constants/theme";

export function LegalAgreementLinks() {
  const { t } = useTranslation();
  return (
    <View style={{ gap: SPACING.xs }}>
      <AppText size="xs" tone="secondary" style={{ textAlign: "center" }}>
        {t("auth.legalAgreement")}
      </AppText>
      <Button
        variant="ghost"
        label={t("account.termsOfUse")}
        accessibilityHint={t("auth.opensInBrowser")}
        onPress={() => void Linking.openURL(`${WEB_URL}${WEB_TERMS_OF_USE_PATH}`)}
      />
      <Button
        variant="ghost"
        label={t("account.privacyPolicy")}
        accessibilityHint={t("auth.opensInBrowser")}
        onPress={() => void Linking.openURL(`${WEB_URL}${WEB_PRIVACY_POLICY_PATH}`)}
      />
    </View>
  );
}
