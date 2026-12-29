import { MobileIconBadge } from "@/components/mobile-icon-badge";
import { Progress } from "@/components/ui/progress";
import { LibraryPreviewFan } from "@/features/library/components/library-preview-fan";
import { MOBILE_LIST_ROW_CLASS } from "@/lib/constants/nav";
import { SET_COMPLETION_MISSING_CARD_CLASS, setCompletionPath } from "@/lib/constants/set-completion";
import type { SetCompletionItemProps } from "@/lib/interfaces/set-completion";
import { cn } from "@/lib/utils";
import { completionPercent, formatCompletionPercent, isSetComplete } from "@magic-vault/shared";
import { IconAlbum } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function SetCompletionRow({ set, scope, goal }: SetCompletionItemProps) {
  const { t, i18n } = useTranslation("collections");
  const isComplete = isSetComplete(set);
  return (
    <li>
      <Link to={setCompletionPath(scope, set.code, goal)} className={cn(MOBILE_LIST_ROW_CLASS, "min-h-16")}>
        <span
          className={cn(
            "flex w-10 shrink-0 justify-center",
            set.ownedCount === 0 && SET_COMPLETION_MISSING_CARD_CLASS,
          )}
        >
          {set.previewImages.length > 0 ? (
            <LibraryPreviewFan images={set.previewImages} />
          ) : (
            <MobileIconBadge tone="neutral">
              <IconAlbum />
            </MobileIconBadge>
          )}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="flex items-baseline gap-3">
            <span className="min-w-0 flex-1 truncate">{set.name}</span>
            <span className="shrink-0 font-semibold tabular-nums">
              {t("setCompletion.percent", {
                percent: formatCompletionPercent(completionPercent(set.ownedCount, set.cardCount), i18n.language),
              })}
            </span>
          </span>
          <Progress
            value={set.ownedCount}
            max={set.cardCount}
            indicatorClassName={cn(isComplete && "bg-success")}
            decorative
          />
          <span className="flex gap-3 text-xs font-normal text-foreground/70 tabular-nums">
            <span className="min-w-0 flex-1 truncate">
              {isComplete && (
                <>
                  <span className="font-medium text-success-foreground">{t("setCompletion.status.complete")}</span>
                  {" · "}
                </>
              )}
              {set.code.toUpperCase()}
            </span>
            <span className="shrink-0">
              {t("setCompletion.progress", { owned: set.ownedCount, total: set.cardCount })}
            </span>
          </span>
        </span>
      </Link>
    </li>
  );
}
