import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import type { GuideChecklistItemProps } from "@/lib/interfaces/guide";
import { cn } from "@/lib/utils";
import { IconArrowDown } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function GuideChecklistItem({
  id,
  checked,
  onToggle,
  number,
  children,
  description,
  details,
  aside,
  className,
  isCurrent = false,
  onCompleteAndAdvance,
}: GuideChecklistItemProps) {
  const { t } = useTranslation("common");

  return (
    <div className={cn("group/anchor flex gap-2.5", className)}>
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={onToggle}
        className="mt-0.75"
      />
      <div className="min-w-0 flex-1">
        <label
          htmlFor={id}
          className="flex cursor-pointer items-baseline gap-2.5"
        >
          {number && (
            <span
              className={cn(
                "min-w-9 shrink-0 font-heading text-sm font-semibold text-primary tabular-nums",
                checked && "text-foreground/70",
              )}
            >
              {number}
            </span>
          )}
          <span
            className={cn(
              "max-w-2xl text-sm/relaxed",
              description && "font-medium",
              checked &&
                "text-foreground/70 line-through decoration-foreground/70",
            )}
          >
            {children}
            {isCurrent && (
              <span className="ml-2 inline-block rounded-sm bg-primary/10 px-1.5 align-baseline font-medium whitespace-nowrap text-primary no-underline dark:bg-primary/20 dark:text-primary-foreground">
                {t("guide.step.current")}
              </span>
            )}
          </span>
        </label>
        {description && !checked && (
          <div className="mt-1 max-w-2xl text-sm/relaxed text-pretty">
            {description}
          </div>
        )}
        {details}
        {isCurrent && onCompleteAndAdvance && (
          <Button
            type="button"
            className="mt-3"
            onClick={onCompleteAndAdvance}
          >
            <IconArrowDown />
            {t("guide.step.completeAndAdvance")}
          </Button>
        )}
      </div>
      {aside}
    </div>
  );
}
