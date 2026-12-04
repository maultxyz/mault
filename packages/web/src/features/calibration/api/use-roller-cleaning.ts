import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useSerial } from "@/features/scanner/api/use-serial";
import {
  ROLLER_CLEANING_STOP_COMMAND,
  rollerCleaningStartCommand,
} from "@magic-vault/shared";
import { useCallback, useEffect, useRef, useState } from "react";

export function useRollerCleaning(
  canCleanRollers: boolean,
  feederSpeed: number,
) {
  const isRollerCleaningEnabled = useFeatureFlag("rollerCleaning");
  const { sendCommand } = useSerial();
  const [isCleaningRollers, setIsCleaningRollers] = useState(false);
  const isCleaningRollersRef = useRef(false);
  const sendCommandRef = useRef(sendCommand);
  sendCommandRef.current = sendCommand;

  const stopCleaningRollers = useCallback(() => {
    if (!isCleaningRollersRef.current) return;
    isCleaningRollersRef.current = false;
    setIsCleaningRollers(false);
    void sendCommandRef.current(JSON.stringify(ROLLER_CLEANING_STOP_COMMAND));
  }, []);

  const startCleaningRollers = useCallback(async () => {
    if (!canCleanRollers || isCleaningRollersRef.current) return;
    isCleaningRollersRef.current = true;
    setIsCleaningRollers(true);
    const sent = await sendCommandRef.current(
      JSON.stringify(rollerCleaningStartCommand(feederSpeed)),
    );
    if (!sent) {
      isCleaningRollersRef.current = false;
      setIsCleaningRollers(false);
    }
  }, [canCleanRollers, feederSpeed]);

  useEffect(() => {
    if (!canCleanRollers) stopCleaningRollers();
  }, [canCleanRollers, stopCleaningRollers]);

  useEffect(() => stopCleaningRollers, [feederSpeed, stopCleaningRollers]);

  return {
    isRollerCleaningEnabled,
    isCleaningRollers,
    startCleaningRollers,
    stopCleaningRollers,
  };
}
