import { MOBILE_SCAN_PATH } from "@/lib/constants/nav";
import {
  MOBILE_HOME_QUICK_ACTION_CLASS,
  MOBILE_HOME_QUICK_ACTION_ICON_CLASS,
} from "@/lib/constants/home";
import { IN_PERSON_TRADE_PATH } from "@/lib/constants/trade-offers";
import { openGlobalSearch } from "@/lib/global-search-store";
import { cn } from "@/lib/utils";
import { IconArrowsExchange, IconPlus, IconScan } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function MobileHomeQuickActions() {
  const { t } = useTranslation("home");

  return (
    <div className="grid grid-cols-3 gap-2">
      <Link to={MOBILE_SCAN_PATH} className={MOBILE_HOME_QUICK_ACTION_CLASS}>
        <span
          aria-hidden
          className={cn(
            MOBILE_HOME_QUICK_ACTION_ICON_CLASS,
            "bg-primary text-primary-foreground",
          )}
        >
          <IconScan className="size-5.5" />
        </span>
        {t("quickActions.scan")}
      </Link>
      <button
        type="button"
        onClick={() => openGlobalSearch()}
        className={MOBILE_HOME_QUICK_ACTION_CLASS}
      >
        <span
          aria-hidden
          className={cn(MOBILE_HOME_QUICK_ACTION_ICON_CLASS, "border bg-card")}
        >
          <IconPlus className="size-5.5" />
        </span>
        {t("quickActions.addCard")}
      </button>
      <Link to={IN_PERSON_TRADE_PATH} className={MOBILE_HOME_QUICK_ACTION_CLASS}>
        <span
          aria-hidden
          className={cn(MOBILE_HOME_QUICK_ACTION_ICON_CLASS, "border bg-card")}
        >
          <IconArrowsExchange className="size-5.5" />
        </span>
        {t("quickActions.trade")}
      </Link>
    </div>
  );
}
