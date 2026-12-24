import { Badge } from "@/components/ui/badge";
import { pricingWorkspacePath } from "@/features/business/lib/pricing-workspace";
import {
  PRICING_WORKSPACE_REVIEW_VIEWS,
  PRICING_WORKSPACE_SETUP_VIEWS,
} from "@/lib/constants/business";
import type {
  PricingWorkspaceRailItemProps,
  PricingWorkspaceRailProps,
} from "@/lib/interfaces/business";
import { sidebarItemClassName } from "@/lib/sidebar-item";
import { cn } from "@/lib/utils";
import { FALLBACK_PRICING_RULE_ID, formatCompactNumber, PRICING_RULES_MAX } from "@magic-vault/shared";
import { IconAlertCircle, IconPlus } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

function RailItem({
  to,
  isActive,
  label,
  leading,
  count,
  countLabel,
  isMuted = false,
  needsAttention = false,
  note,
}: PricingWorkspaceRailItemProps) {
  return (
    <li>
      <Link
        to={to}
        aria-current={isActive ? "page" : undefined}
        className={cn(
          sidebarItemClassName({ isActive }),
          "w-full justify-start gap-2 border-0 px-2",
        )}
      >
        {leading}
        <span className={cn("min-w-0 flex-1 truncate text-left", isMuted && "text-foreground/70")}>
          {label}
        </span>
        {note && (
          <span className="flex shrink-0 items-center gap-1 text-xs text-foreground/70">
            {needsAttention && (
              <IconAlertCircle aria-hidden="true" className="size-3.5 text-destructive" />
            )}
            {note}
          </span>
        )}
        {count != null &&
          (needsAttention && !note ? (
            <Badge variant="warning" className="tabular-nums">
              <span aria-hidden="true">{formatCompactNumber(count)}</span>
              <span className="sr-only">{countLabel}</span>
            </Badge>
          ) : (
            <span className="shrink-0 text-xs text-foreground/70 tabular-nums">
              <span aria-hidden="true">{formatCompactNumber(count)}</span>
              <span className="sr-only">{countLabel}</span>
            </span>
          ))}
      </Link>
    </li>
  );
}

export function PricingWorkspaceRail({
  location,
  views,
  reviewCounts,
  ruleDrafts,
  cardCountByRuleId,
  children,
}: PricingWorkspaceRailProps) {
  const { t } = useTranslation("business");
  const reviewViews = PRICING_WORKSPACE_REVIEW_VIEWS.filter((view) => views.includes(view));
  const groupHeadingClass = "px-2 pb-1 text-xs font-semibold text-foreground/70";
  const cardCountProps = (ruleId: string) => {
    const count = cardCountByRuleId.get(ruleId) ?? 0;
    return { count, countLabel: t("pricingWorkspace.rail.cardCount", { count }) };
  };

  return (
    <div className="flex w-52 shrink-0 flex-col border-r bg-sidebar/70 lg:w-60">
      <nav
        aria-label={t("pricingWorkspace.rail.label")}
        className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-2"
      >
        {reviewViews.length > 0 && (
          <div>
            <h2 className={groupHeadingClass}>{t("pricingWorkspace.rail.review")}</h2>
            <ul className="flex flex-col gap-0.5">
              {reviewViews.map((view) => {
                const count = reviewCounts[view];
                return (
                  <RailItem
                    key={view}
                    to={pricingWorkspacePath(view)}
                    isActive={location.view === view}
                    label={t(`pricingWorkspace.views.${view}`)}
                    count={count && count > 0 ? count : undefined}
                    countLabel={t("pricingWorkspace.rail.cardCount", { count: count ?? 0 })}
                    needsAttention={view !== "atLimit"}
                  />
                );
              })}
            </ul>
          </div>
        )}
        <div>
          <h2 className={groupHeadingClass}>{t("pricingWorkspace.rail.rules")}</h2>
          <ul>
            <RailItem
              to={pricingWorkspacePath("base")}
              isActive={location.view === "base"}
              label={t("pricingWorkspace.views.base")}
            />
          </ul>
          <ol className="flex flex-col gap-0.5 pt-0.5" aria-label={t("pricingWorkspace.rail.rulesInOrder")}>
            {ruleDrafts.rules.map((rule, index) => {
              const isUnfinished = ruleDrafts.unfinishedValuesByRuleId.has(rule.id);
              return (
                <RailItem
                  key={rule.id}
                  to={pricingWorkspacePath("rule", rule.id)}
                  isActive={location.view === "rule" && location.ruleId === rule.id}
                  leading={
                    <span aria-hidden="true" className="w-3 shrink-0 text-xs text-foreground/70 tabular-nums">
                      {index + 1}
                    </span>
                  }
                  label={rule.name}
                  isMuted={!rule.isEnabled}
                  needsAttention={isUnfinished}
                  note={
                    isUnfinished
                      ? t("pricingWorkspace.rail.unfinished")
                      : rule.isEnabled
                        ? undefined
                        : t("pricingRules.off")
                  }
                  {...(rule.isEnabled && !isUnfinished ? cardCountProps(rule.id) : {})}
                />
              );
            })}
            <RailItem
              to={pricingWorkspacePath("rule", FALLBACK_PRICING_RULE_ID)}
              isActive={location.view === "rule" && location.ruleId === FALLBACK_PRICING_RULE_ID}
              leading={
                <span aria-hidden="true" className="w-3 shrink-0 text-xs text-foreground/70 tabular-nums">
                  {ruleDrafts.rules.length + 1}
                </span>
              }
              label={t("pricingRules.everythingElse")}
              {...cardCountProps(FALLBACK_PRICING_RULE_ID)}
            />
          </ol>
          {ruleDrafts.rules.length < PRICING_RULES_MAX && (
            <ul className="pt-0.5">
              <RailItem
                to={pricingWorkspacePath("newRule")}
                isActive={location.view === "newRule"}
                leading={<IconPlus aria-hidden="true" className="size-3 shrink-0" />}
                label={t("pricingRules.add")}
              />
            </ul>
          )}
        </div>
        <div>
          <h2 className={groupHeadingClass}>{t("pricingWorkspace.rail.setup")}</h2>
          <ul className="flex flex-col gap-0.5">
            {PRICING_WORKSPACE_SETUP_VIEWS.filter((view) => views.includes(view)).map((view) => (
              <RailItem
                key={view}
                to={pricingWorkspacePath(view)}
                isActive={location.view === view}
                label={t(`pricingWorkspace.views.${view}`)}
              />
            ))}
          </ul>
        </div>
      </nav>
      {children}
    </div>
  );
}
