import { ROLLER_CLEANING_STOP_COMMAND, rollerCleaningStartCommand } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, Alert } from "react-native";
import { markDeviceServiced } from "@/features/devices/api/devices";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { useActiveOrgId } from "@/hooks/use-org";

export function useRollerCleaning(canCleanRollers: boolean, feederSpeed: number) {
  const { t } = useTranslation();
  const sorter = useSorter();
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  const [isCleaningRollers, setIsCleaningRollers] = useState(false);
  const isCleaningRollersRef = useRef(false);
  const sendCommandRef = useRef(sorter.sendCommand);
  sendCommandRef.current = sorter.sendCommand;

  const stopCleaningRollers = useCallback(() => {
    if (!isCleaningRollersRef.current) return;
    isCleaningRollersRef.current = false;
    setIsCleaningRollers(false);
    sendCommandRef.current(ROLLER_CLEANING_STOP_COMMAND);
  }, []);

  const startCleaningRollers = useCallback(() => {
    if (!canCleanRollers || isCleaningRollersRef.current) return;
    isCleaningRollersRef.current = true;
    setIsCleaningRollers(true);
    sendCommandRef.current(rollerCleaningStartCommand(feederSpeed));
    AccessibilityInfo.announceForAccessibility(t("calibration.rollerCleaning.activeTitle"));
  }, [canCleanRollers, feederSpeed, t]);

  const canRecordService = billing.data?.fleetHealth === true;
  const device = sorter.device;
  const finishCleaningRollers = useCallback(() => {
    stopCleaningRollers();
    if (!canRecordService || !device) return;
    Alert.alert(
      t("calibration.rollerCleaning.servicePrompt.title", { name: device.name }),
      t("calibration.rollerCleaning.servicePrompt.description"),
      [
        { text: t("calibration.rollerCleaning.servicePrompt.cancel"), style: "cancel" },
        {
          text: t("calibration.rollerCleaning.servicePrompt.confirm"),
          onPress: () => {
            markDeviceServiced(device.guid).catch(() =>
              Alert.alert(t("calibration.rollerCleaning.servicePrompt.failed")),
            );
          },
        },
      ],
    );
  }, [canRecordService, device, stopCleaningRollers, t]);

  useEffect(() => {
    if (!canCleanRollers) stopCleaningRollers();
  }, [canCleanRollers, stopCleaningRollers]);

  useEffect(() => stopCleaningRollers, [feederSpeed, stopCleaningRollers]);

  return {
    isRollerCleaningEnabled: billing.data?.featureFlags?.rollerCleaning === true,
    isCleaningRollers,
    startCleaningRollers,
    finishCleaningRollers,
  };
}
