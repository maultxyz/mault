import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  guideKeepScreenOnStore,
  screenWakeLockSupport,
} from "@/lib/guide-keep-screen-on-store";
import type { GuideKeepScreenOnSwitchProps } from "@/lib/interfaces/guide";
import { cn } from "@/lib/utils";
import { useId, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";

export function GuideKeepScreenOnSwitch({
  className,
}: GuideKeepScreenOnSwitchProps) {
  const { t } = useTranslation("common");
  const switchId = useId();
  const isSupported = useSyncExternalStore(
    screenWakeLockSupport.subscribe,
    screenWakeLockSupport.getSnapshot,
    screenWakeLockSupport.getServerSnapshot,
  );
  const isKeepingScreenOn = useSyncExternalStore(
    guideKeepScreenOnStore.subscribe,
    guideKeepScreenOnStore.getSnapshot,
    () => false,
  );
  if (!isSupported) return null;

  return (
    <div className={cn("flex items-center justify-between gap-3 px-2", className)}>
      <Label htmlFor={switchId} className="text-sm font-normal">
        {t("guide.keepScreenOn")}
      </Label>
      <Switch
        id={switchId}
        checked={isKeepingScreenOn}
        onCheckedChange={guideKeepScreenOnStore.set}
      />
    </div>
  );
}
