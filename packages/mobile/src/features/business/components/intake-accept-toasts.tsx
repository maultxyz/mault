import { router } from "expo-router";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo } from "react-native";
import { useToast } from "@/components/ui/toast-provider";
import { useIntakeAcceptNotice } from "@/features/stream/api/use-app-stream";

export function IntakeAcceptToasts() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const notice = useIntakeAcceptNotice();
  const shownNotice = useRef(notice);

  useEffect(() => {
    if (!notice || shownNotice.current === notice) return;
    shownNotice.current = notice;
    const isFinished = notice.progress === null;
    const message = isFinished
      ? t("business.intake.acceptProgress.finishedToast", { name: notice.customerName })
      : t("business.intake.acceptProgress.failedToast", { name: notice.customerName });
    const detail = isFinished
      ? t("business.intake.acceptProgress.finishedToastDescription", { count: notice.acceptedCardCount ?? 0 })
      : t("business.intake.acceptProgress.failedToastDescription");
    showToast({
      message: `${message}. ${detail}`,
      tone: isFinished ? "success" : "destructive",
      action: {
        label: t("business.intake.acceptProgress.open"),
        onPress: () => router.push({ pathname: "/business/intake/[guid]", params: { guid: notice.guid } }),
      },
    });
    AccessibilityInfo.announceForAccessibility(`${message}. ${detail}`);
  }, [notice, showToast, t]);

  return null;
}
