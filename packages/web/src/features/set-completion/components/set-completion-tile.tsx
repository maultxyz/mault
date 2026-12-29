import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { CollectionPreviewStack } from "@/features/collections/components/collection-preview-stack";
import { COLLECTION_TILE_CLASS } from "@/lib/constants/collections";
import { SET_COMPLETION_NOT_STARTED_PREVIEW_CLASS, setCompletionPath } from "@/lib/constants/set-completion";
import type { SetCardLocationState, SetCompletionItemProps } from "@/lib/interfaces/set-completion";
import { cn } from "@/lib/utils";
import { completionPercent, formatCompletionPercent, isSetComplete } from "@magic-vault/shared";
import { IconCheck } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";

export function SetCompletionTile({ set, scope, goal }: SetCompletionItemProps) {
  const { t, i18n } = useTranslation("collections");
  const { pathname, search } = useLocation();
  const isComplete = isSetComplete(set);
  const locationState: SetCardLocationState = { setListPath: `${pathname}${search}` };
  return (
    <li className="flex">
      <Link
        to={setCompletionPath(scope, set.code, goal)}
        state={locationState}
        className={cn(
          COLLECTION_TILE_CLASS,
          "w-full outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring",
        )}
      >
        <div className={cn(set.ownedCount === 0 && SET_COMPLETION_NOT_STARTED_PREVIEW_CLASS)}>
          <CollectionPreviewStack images={set.previewImages} />
        </div>
        {isComplete && (
          <Badge variant="success" className="absolute top-2 left-2 z-40 shadow-sm">
            <IconCheck aria-hidden />
            {t("setCompletion.status.complete")}
          </Badge>
        )}
        <div className="flex flex-col gap-1.5 border-t px-3 py-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="min-w-0 truncate text-sm font-semibold" title={set.name}>
              {set.name}
            </span>
            <span className="shrink-0 text-sm font-semibold tabular-nums">
              {t("setCompletion.percent", {
                percent: formatCompletionPercent(completionPercent(set.ownedCount, set.cardCount), i18n.language),
              })}
            </span>
          </div>
          <Progress
            value={set.ownedCount}
            max={set.cardCount}
            indicatorClassName={cn(isComplete && "bg-success")}
            decorative
          />
          <div className="flex justify-between gap-2 text-xs text-foreground/70 tabular-nums">
            <span className="min-w-0 truncate">{set.code.toUpperCase()}</span>
            <span className="shrink-0">
              {t("setCompletion.progress", { owned: set.ownedCount, total: set.cardCount })}
            </span>
          </div>
        </div>
      </Link>
    </li>
  );
}
