import { badgeVariants } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { IconDeviceLaptop } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function DeviceSettingBadge() {
  const { t } = useTranslation("common");
  return (
    <Tooltip showsWhenTooltipsAreOff>
      <TooltipTrigger
        render={
          <button
            type="button"
            className={badgeVariants({ variant: "outline", className: "cursor-help" })}
          />
        }
      >
        <IconDeviceLaptop aria-hidden="true" />
        {t("settingScope.device")}
        <span className="sr-only">{t("settingScope.deviceDescription")}</span>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">
        {t("settingScope.deviceDescription")}
      </TooltipContent>
    </Tooltip>
  );
}
