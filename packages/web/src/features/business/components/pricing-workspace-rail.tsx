import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { pricingWorkspacePath } from "@/features/business/lib/pricing-workspace";
import {
  PRICING_WORKSPACE_REVIEW_VIEWS,
  PRICING_WORKSPACE_SETUP_VIEWS,
} from "@/lib/constants/business";
import type {
  PricingWorkspaceRailItemProps,
  PricingWorkspaceRailProps,
} from "@/lib/interfaces/business";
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
  isWork = false,
  needsAttention = false,
  note,
  dataTour,
}: PricingWorkspaceRailItemProps) {
  const { i18n } = useTranslation("business");
  const countText = count != null && (
    <>
      <span aria-hidden="true">{formatCompactNumber(count, i18n.language)}</span>
      <span className="sr-only">{countLabel}</span>
    </>
  );
  return (
    <li data-tour={dataTour}>
      <Link
        to={to}
        aria-current={isActive ? "page" : undefined}
        className={cn(
          buttonVariants({ variant: isActive ? "selected" : "ghost" }),
          "w-full justify-start gap-2 px-2",
        )}
      >
        {leading}
        <span className={cn("min-w-0 flex-1 truncate text-left", isMuted && !isActive && "text-foreground/70")}>
          {label}
        </span>
        {note && (
          <span className="flex shrink-0 items-center gap-1 text-xs font-normal text-foreground/70">
            {needsAttention && (
              <IconAlertCircle aria-hidden="true" className="size-3.5 text-destructive" />
            )}
            {note}
          </span>
        )}
        {countText &&
          (isWork ? (
            <Badge variant="secondary" className="tabular-nums">
              {countText}
            </Badge>
          ) : (
            <span className="shrink-0 text-xs font-normal text-foreground/70 tabular-nums">
              {countText}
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
  const groupHeadingClass = "px-[9px] pt-1 pb-1 text-xs font-semibold text-foreground/70";
  const cardCountProps = (ruleId: string) => {
    const count = cardCountByRuleId.get(ruleId) ?? 0;
    return { count, countLabel: t("pricingWorkspace.rail.cardCount", { count }) };
  };

  return (
    <>
      <nav
        aria-label={t("pricingWorkspace.rail.label")}
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto"
      >
        {reviewViews.length > 0 && (
          <div data-tour="pricing-review">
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
                    isWork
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
          <ol
            className="flex flex-col gap-0.5 pt-0.5"
            aria-label={t("pricingWorkspace.rail.rulesInOrder")}
            data-tour="pricing-rules-list"
          >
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
              dataTour="pricing-rules-everything-else"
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
                dataTour="pricing-rules-add"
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
    </>
  );
}
