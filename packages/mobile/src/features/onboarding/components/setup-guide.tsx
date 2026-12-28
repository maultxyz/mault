import { planMobileSetupSteps, type MobileSetupStep } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, Linking, View } from "react-native";
import Animated from "react-native-reanimated";
import { useCameraPermission } from "react-native-vision-camera";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { PageLoading } from "@/components/ui/page-loading";
import { ProgressBar } from "@/components/ui/progress-bar";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Screen } from "@/components/ui/screen";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { SetupGuideStepLayout } from "@/features/onboarding/components/setup-guide-step-layout";
import { markSetupGuideCompleted } from "@/features/onboarding/lib/setup-guide-storage";
import { useLayoutMotion } from "@/hooks/use-layout-motion";
import { useActiveOrgId } from "@/hooks/use-org";
import { STEP_BACK_ENTERING, STEP_FORWARD_ENTERING } from "@/lib/constants/motion";
import { SETUP_GUIDE_STEP_ICONS } from "@/lib/constants/onboarding";
import { SPACING } from "@/lib/constants/theme";

export function SetupGuide() {
  const whenMotionAllowed = useLayoutMotion();
  const { t } = useTranslation();
  const orgId = useActiveOrgId();
  const collections = useQuery(collectionsQueryOptions(orgId));
  const cameraPermission = useCameraPermission();
  const [steps, setSteps] = useState<MobileSetupStep[] | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [isGoingBack, setIsGoingBack] = useState(false);

  if (!steps && collections.data) {
    setSteps(planMobileSetupSteps({ hasCollectionAtStart: collections.data.length > 0 }));
  }

  useEffect(() => {
    markSetupGuideCompleted();
  }, []);

  const step = steps?.[stepIndex] ?? null;
  const createdCollection =
    collections.data?.find((collection) => collection.isActive) ?? collections.data?.[0] ?? null;

  useEffect(() => {
    if (stepIndex > 0 && step) AccessibilityInfo.announceForAccessibility(t(`setupGuide.${step}.title`));
  }, [stepIndex, step, t]);

  const goToNextStep = () => {
    setIsGoingBack(false);
    setStepIndex((index) => index + 1);
  };
  const goToPreviousStep = () => {
    setIsGoingBack(true);
    setStepIndex((index) => index - 1);
  };
  const leaveSetupGuide = () => router.back();
  const startScanning = () => {
    router.back();
    router.navigate("/scan");
  };

  const primaryAction = (() => {
    switch (step) {
      case "welcome":
        return <Button size="lg" label={t("setupGuide.welcome.start")} onPress={goToNextStep} />;
      case "collection":
        return createdCollection ? (
          <Button size="lg" label={t("setupGuide.continue")} onPress={goToNextStep} />
        ) : (
          <Button size="lg" icon="plus" label={t("setupGuide.collection.create")} onPress={() => router.push("/collection-new")} />
        );
      case "camera":
        return cameraPermission.hasPermission || !cameraPermission.canRequestPermission ? (
          <Button size="lg" label={t("setupGuide.continue")} onPress={goToNextStep} />
        ) : (
          <Button size="lg" icon="camera" label={t("setupGuide.camera.allow")} onPress={() => void cameraPermission.requestPermission()} />
        );
      case "done":
        return <Button size="lg" icon="scan" label={t("setupGuide.done.startScanning")} onPress={startScanning} />;
      default:
        return null;
    }
  })();

  const footer = step ? (
    <View style={{ gap: SPACING.sm }}>
      {primaryAction}
      {step === "camera" && !cameraPermission.hasPermission && cameraPermission.canRequestPermission ? (
        <Button variant="ghost" label={t("setupGuide.continue")} onPress={goToNextStep} />
      ) : null}
      {step !== "done" ? <Button variant="ghost" label={t("setupGuide.skip")} onPress={leaveSetupGuide} /> : null}
    </View>
  ) : null;

  const stepContent = (() => {
    switch (step) {
      case "welcome":
        return (
          <SetupGuideStepLayout
            icon={SETUP_GUIDE_STEP_ICONS.welcome}
            title={t("setupGuide.welcome.title")}
            description={t("setupGuide.welcome.description")}
          />
        );
      case "collection":
        return createdCollection ? (
          <SetupGuideStepLayout
            icon="success"
            iconTone="success"
            title={t("setupGuide.collection.created", { name: createdCollection.name })}
            description={t("setupGuide.collection.createdDescription")}
          />
        ) : (
          <SetupGuideStepLayout
            icon={SETUP_GUIDE_STEP_ICONS.collection}
            title={t("setupGuide.collection.title")}
            description={t("setupGuide.collection.description")}
          />
        );
      case "camera":
        return cameraPermission.hasPermission ? (
          <SetupGuideStepLayout
            icon="success"
            iconTone="success"
            title={t("setupGuide.camera.granted")}
            description={t("setupGuide.camera.description")}
          />
        ) : (
          <SetupGuideStepLayout
            icon={SETUP_GUIDE_STEP_ICONS.camera}
            title={t("setupGuide.camera.title")}
            description={t("setupGuide.camera.description")}
          >
            {cameraPermission.canRequestPermission ? null : (
              <View style={{ alignItems: "center", gap: SPACING.md }}>
                <AppText tone="secondary" style={{ textAlign: "center" }}>
                  {t("setupGuide.camera.blocked")}
                </AppText>
                <Button variant="secondary" label={t("common.openSettings")} onPress={() => void Linking.openSettings()} />
              </View>
            )}
          </SetupGuideStepLayout>
        );
      case "done":
        return (
          <SetupGuideStepLayout
            icon={SETUP_GUIDE_STEP_ICONS.done}
            title={t("setupGuide.done.title")}
            description={t("setupGuide.done.description")}
            celebrates
          />
        );
      default:
        return null;
    }
  })();

  const progressLabel = steps ? t("setupGuide.progress", { current: stepIndex + 1, total: steps.length }) : null;

  return (
    <Screen
      header={
        <PageHeader
          title={t("setupGuide.title")}
          subtitle={progressLabel}
          onBack={stepIndex > 0 ? goToPreviousStep : undefined}
        />
      }
      footer={footer}
    >
      {collections.isError && !collections.data ? (
        <QueryErrorState error={collections.error} onRetry={() => void collections.refetch()} isRetrying={collections.isFetching} />
      ) : steps ? (
        <View style={{ gap: SPACING.lg }}>
          <View style={{ flexDirection: "row" }}>
            <ProgressBar
              fraction={(stepIndex + 1) / steps.length}
              accessibilityValue={{ min: 1, max: steps.length, now: stepIndex + 1, text: progressLabel ?? undefined }}
            />
          </View>
          <Animated.View key={step} entering={whenMotionAllowed(isGoingBack ? STEP_BACK_ENTERING : STEP_FORWARD_ENTERING)}>
            {stepContent}
          </Animated.View>
        </View>
      ) : (
        <PageLoading />
      )}
    </Screen>
  );
}
