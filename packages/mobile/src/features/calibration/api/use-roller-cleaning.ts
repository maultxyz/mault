import { ROLLER_CLEANING_STOP_COMMAND, rollerCleaningStartCommand } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo } from "react-native";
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

  useEffect(() => {
    if (!canCleanRollers) stopCleaningRollers();
  }, [canCleanRollers, stopCleaningRollers]);

  useEffect(() => stopCleaningRollers, [feederSpeed, stopCleaningRollers]);

  return {
    isRollerCleaningEnabled: billing.data?.featureFlags?.rollerCleaning === true,
    isCleaningRollers,
    startCleaningRollers,
    stopCleaningRollers,
  };
}
