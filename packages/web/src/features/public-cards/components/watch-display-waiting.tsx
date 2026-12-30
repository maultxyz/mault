import {
  WATCH_DISPLAY_ART_BOX_CLASS,
  WATCH_DISPLAY_ART_CLASS,
  WATCH_DISPLAY_DETAILS_CLASS,
} from "@/lib/constants/public-cards";
import { cn } from "@/lib/utils";
import { IconCards } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function WatchDisplayWaiting() {
  const { t } = useTranslation("scanner");
  return (
    <section className="contents">
      <div className={WATCH_DISPLAY_ART_BOX_CLASS}>
        <div
          className={cn(
            WATCH_DISPLAY_ART_CLASS,
            "flex items-center justify-center border bg-foreground/6 text-foreground/70",
          )}
        >
          <IconCards aria-hidden className="size-1/4" stroke={1.5} />
        </div>
      </div>
      <div className={WATCH_DISPLAY_DETAILS_CLASS}>
        <h2 className="font-heading font-bold tracking-tight text-balance text-display-title">
          {t("watchDisplay.waitingTitle")}
        </h2>
        <p className="text-lg text-foreground/70">{t("watchDisplay.waitingDescription")}</p>
      </div>
    </section>
  );
}
