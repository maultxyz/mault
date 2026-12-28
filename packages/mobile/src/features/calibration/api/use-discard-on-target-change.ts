import { useEffect, useRef } from "react";

export function useDiscardOnTargetChange(deviceGuid: string | null, discard: () => void) {
  const lastDeviceGuidRef = useRef(deviceGuid);
  useEffect(() => {
    if (!deviceGuid) return;
    const isOtherSorter = !!lastDeviceGuidRef.current && lastDeviceGuidRef.current !== deviceGuid;
    lastDeviceGuidRef.current = deviceGuid;
    if (isOtherSorter) discard();
  }, [deviceGuid, discard]);
}
