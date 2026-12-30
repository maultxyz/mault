import {
  publishMachineStatus,
  removeMachineStatus,
  removeMachineStatusOnPageExit,
} from "@/features/machines/api/machines";
import {
  MACHINE_STATUS_HEARTBEAT_MS,
  MACHINE_STATUS_PUBLISH_DEBOUNCE_MS,
  machineProgressWaitMs,
  type MachineStatusInput,
} from "@magic-vault/shared";
import { useEffect, useMemo, useRef, useState } from "react";

export function useMachineStatusPublishing(machineId: string, input: MachineStatusInput) {
  const signature = useMemo(() => JSON.stringify(input), [input]);
  const [heartbeat, setHeartbeat] = useState(0);
  const published = useRef<{ machineId: string; status: MachineStatusInput; publishedAt: number } | null>(null);
  const needsHeartbeat = input.runState === "running" || input.runState === "attention";

  useEffect(() => {
    const status = JSON.parse(signature) as MachineStatusInput;
    const lastPublished = published.current?.machineId === machineId ? published.current : null;
    const timer = setTimeout(
      () => {
        published.current = { machineId, status, publishedAt: Date.now() };
        void publishMachineStatus(machineId, status).catch(() => undefined);
      },
      Math.max(
        MACHINE_STATUS_PUBLISH_DEBOUNCE_MS,
        machineProgressWaitMs(lastPublished, status, Date.now()),
      ),
    );
    return () => clearTimeout(timer);
  }, [machineId, signature, heartbeat]);

  useEffect(() => {
    if (!needsHeartbeat) return;
    const timer = setInterval(() => setHeartbeat((beat) => beat + 1), MACHINE_STATUS_HEARTBEAT_MS);
    return () => clearInterval(timer);
  }, [needsHeartbeat]);

  useEffect(() => {
    const removeOnExit = () => void removeMachineStatusOnPageExit(machineId);
    window.addEventListener("pagehide", removeOnExit);
    return () => {
      window.removeEventListener("pagehide", removeOnExit);
      void removeMachineStatus(machineId).catch(() => undefined);
    };
  }, [machineId]);
}
