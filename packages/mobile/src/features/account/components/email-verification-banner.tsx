import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { useNeedsEmailVerification } from "@/features/account/api/use-needs-email-verification";
import { useSession } from "@/lib/auth/session";
import { VERIFY_EMAIL_PATHNAME } from "@/lib/constants/auth";
import { EMAIL_VERIFICATION_DISMISSED_KEY_PREFIX } from "@/lib/constants/storage-keys";
import { SPACING } from "@/lib/constants/theme";
import { readKv, writeKv } from "@/lib/storage/kv";

export function EmailVerificationBanner() {
  const { t } = useTranslation();
  const { user } = useSession();
  const needsVerification = useNeedsEmailVerification();
  const dismissedKey = `${EMAIL_VERIFICATION_DISMISSED_KEY_PREFIX}${user?.id ?? ""}`;
  const [dismissedInThisView, setDismissedInThisView] = useState<string | null>(null);
  if (!needsVerification || dismissedInThisView === dismissedKey || readKv(dismissedKey)) return null;
  return (
    <Callout
      tone="warning"
      title={t("account.verifyEmail.banner", { email: user?.email ?? "" })}
      action={
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm }}>
          <Button size="sm" label={t("account.verifyEmail.submit")} onPress={() => router.push(VERIFY_EMAIL_PATHNAME)} />
          <Button
            size="sm"
            variant="ghost"
            label={t("common.dismiss")}
            onPress={() => {
              writeKv(dismissedKey, "1");
              setDismissedInThisView(dismissedKey);
            }}
          />
        </View>
      }
    />
  );
}
