import { EmptyState } from "@/components/empty-state";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useCollections } from "@/features/collections/api/use-collections";
import { CreateCollectionDialog } from "@/features/collections/components/create-collection-dialog";
import { useCameraAccess } from "@/features/onboarding/api/use-camera-access";
import { markTourCompleted } from "@/features/onboarding/lib/tour-storage";
import { MOBILE_SETUP_STEP_ICONS } from "@/lib/constants/mobile-setup";
import {
  MOBILE_HOME_PATH,
  MOBILE_NAV_SCROLL_PADDING_CLASS,
  MOBILE_PAGE_BODY_CLASS,
  MOBILE_SCAN_PATH,
} from "@/lib/constants/nav";
import { MOBILE_SETUP_COMPLETED_KEY } from "@/lib/constants/storage-keys";
import { cn } from "@/lib/utils";
import { planMobileSetupSteps, type MobileSetupStep } from "@magic-vault/shared";
import { IconCircleCheck, IconPlus } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

export function MobileSetupGuide() {
  const { t } = useTranslation("onboarding");
  const { t: tCommon } = useTranslation("common");
  const { t: tCollections } = useTranslation("collections");
  const navigate = useNavigate();
  const { collections, activeCollection, isLoading, isError, refetch } = useCollections();
  const { cameraAccess, isRequestingCameraAccess, requestCameraAccess } = useCameraAccess();
  const [steps, setSteps] = useState<MobileSetupStep[] | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [isCreatingCollection, setIsCreatingCollection] = useState(false);

  if (!steps && !isLoading && !isError) {
    setSteps(planMobileSetupSteps({ hasCollectionAtStart: collections.length > 0 }));
  }

  useEffect(() => {
    markTourCompleted(MOBILE_SETUP_COMPLETED_KEY);
  }, []);

  const step = steps?.[stepIndex] ?? null;
  const createdCollection = activeCollection ?? collections[0] ?? null;
  const progressLabel = steps ? t("mobileSetup.progress", { current: stepIndex + 1, total: steps.length }) : undefined;
  const goToNextStep = () => setStepIndex((index) => index + 1);
  const continueButton = (
    <Button className="w-full" onClick={goToNextStep}>
      {t("mobileSetup.continue")}
    </Button>
  );
  const skipButton = (
    <Button variant="ghost" className="w-full" onClick={() => navigate(MOBILE_HOME_PATH)}>
      {t("mobileSetup.skip")}
    </Button>
  );

  const stepView = (() => {
    switch (step) {
      case "welcome":
        return {
          icon: MOBILE_SETUP_STEP_ICONS.welcome,
          title: t("mobileSetup.welcome.title"),
          description: t("mobileSetup.welcome.description"),
          actions: (
            <Button className="w-full" onClick={goToNextStep}>
              {t("mobileSetup.welcome.start")}
            </Button>
          ),
        };
      case "collection":
        return createdCollection
          ? {
              icon: IconCircleCheck,
              title: t("mobileSetup.collection.created", { name: createdCollection.name }),
              description: t("mobileSetup.collection.createdDescription"),
              actions: continueButton,
            }
          : {
              icon: MOBILE_SETUP_STEP_ICONS.collection,
              title: t("mobileSetup.collection.title"),
              description: t("mobileSetup.collection.description"),
              actions: (
                <Button className="w-full" onClick={() => setIsCreatingCollection(true)}>
                  <IconPlus />
                  {t("mobileSetup.collection.create")}
                </Button>
              ),
            };
      case "camera":
        if (cameraAccess === "granted") {
          return {
            icon: IconCircleCheck,
            title: t("mobileSetup.camera.granted"),
            description: t("mobileSetup.camera.description"),
            actions: continueButton,
          };
        }
        return {
          icon: MOBILE_SETUP_STEP_ICONS.camera,
          title: t("mobileSetup.camera.title"),
          description:
            cameraAccess === "denied" ? t("mobileSetup.camera.blocked") : t("mobileSetup.camera.description"),
          actions:
            cameraAccess === "denied" ? (
              continueButton
            ) : (
              <>
                <Button
                  className="w-full"
                  disabled={isRequestingCameraAccess}
                  onClick={() => void requestCameraAccess()}
                >
                  {t("mobileSetup.camera.allow")}
                </Button>
                <Button variant="outline" className="w-full" onClick={goToNextStep}>
                  {t("mobileSetup.continue")}
                </Button>
              </>
            ),
        };
      case "done":
        return {
          icon: MOBILE_SETUP_STEP_ICONS.done,
          title: t("mobileSetup.done.title"),
          description: t("mobileSetup.done.description"),
          actions: (
            <Button className="w-full" onClick={() => navigate(MOBILE_SCAN_PATH)}>
              {t("mobileSetup.done.startScanning")}
            </Button>
          ),
        };
      default:
        return null;
    }
  })();

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <MobilePageHeader
        title={t("mobileSetup.title")}
        subtitle={progressLabel}
        onBack={stepIndex > 0 ? () => setStepIndex((index) => index - 1) : undefined}
      />
      <div className={cn("min-h-0 flex-1 overflow-y-auto", MOBILE_NAV_SCROLL_PADDING_CLASS)}>
        <div className={MOBILE_PAGE_BODY_CLASS}>
          {isError && collections.length === 0 ? (
            <div className="rounded-card border bg-card px-4">
              <EmptyState
                title={tCollections("loadFailed")}
                titleAs="h2"
                action={
                  <Button variant="outline" onClick={refetch}>
                    {tCommon("tryAgain")}
                  </Button>
                }
              />
            </div>
          ) : steps && stepView ? (
            <>
              <Progress value={stepIndex + 1} max={steps.length} aria-label={progressLabel} />
              <p className="sr-only" role="status">
                {stepIndex > 0 ? `${progressLabel}: ${stepView.title}` : ""}
              </p>
              <div className="rounded-card border bg-card px-4">
                <EmptyState
                  icon={stepView.icon}
                  title={stepView.title}
                  titleAs="h2"
                  description={stepView.description}
                  action={
                    <div className="flex w-full max-w-xs flex-col gap-1.5">
                      {stepView.actions}
                      {step !== "done" && skipButton}
                    </div>
                  }
                />
              </div>
            </>
          ) : (
            <Skeleton className="h-72 rounded-card" />
          )}
        </div>
      </div>
      <CreateCollectionDialog open={isCreatingCollection} onOpenChange={setIsCreatingCollection} />
    </div>
  );
}
