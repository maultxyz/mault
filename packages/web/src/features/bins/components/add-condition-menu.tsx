import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useOfferedRuleFieldDefinitions } from "@/features/bins/api/rule-field-scope";
import type { AddConditionMenuProps } from "@/lib/interfaces/bins";
import { ruleBuilderFields, type FieldMeta } from "@magic-vault/shared";
import { IconPlus } from "@tabler/icons-react";
import { useId, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

export function AddConditionMenu({
  label,
  ariaLabel,
  variant = "outline",
  disabled = false,
  onPick,
}: AddConditionMenuProps) {
  const { t } = useTranslation("bins");
  const ruleFieldDefinitions = useOfferedRuleFieldDefinitions();
  const menuId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const fields = useMemo(
    () => ruleBuilderFields(ruleFieldDefinitions),
    [ruleFieldDefinitions],
  );
  const matches = (fieldMeta: FieldMeta) =>
    fieldMeta.label.toLowerCase().includes(search.trim().toLowerCase());
  const suggested = fields.suggested.filter(matches);
  const others = fields.others.filter(matches);

  const pick = (fieldMeta: FieldMeta) => {
    setIsOpen(false);
    setSearch("");
    onPick(fieldMeta);
  };

  const fieldButtons = (list: FieldMeta[]) =>
    list.map((fieldMeta) => {
      if (!fieldMeta.unavailableReason) {
        return (
          <li key={fieldMeta.field}>
            <Button
              type="button"
              variant="ghost"
              className="w-full justify-start"
              onClick={() => pick(fieldMeta)}
            >
              {fieldMeta.label}
            </Button>
          </li>
        );
      }
      const reasonId = `${menuId}-${fieldMeta.field}-unavailable`;
      return (
        <li key={fieldMeta.field}>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full justify-start aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
                  disabled
                  focusableWhenDisabled
                  aria-describedby={reasonId}
                />
              }
            >
              {fieldMeta.label}
            </TooltipTrigger>
            <TooltipContent>{fieldMeta.unavailableReason}</TooltipContent>
          </Tooltip>
          <span id={reasonId} className="sr-only">
            {fieldMeta.unavailableReason}
          </span>
        </li>
      );
    });

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant={variant}
            aria-label={ariaLabel}
            disabled={disabled}
          />
        }
      >
        <IconPlus />
        {label}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 gap-2">
        <PopoverTitle>{t("ruleBuilder.flow.pickDetail")}</PopoverTitle>
        <Input
          autoFocus
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t("ruleBuilder.flow.searchDetails")}
          aria-label={t("ruleBuilder.flow.searchDetails")}
        />
        <div className="flex max-h-72 flex-col gap-2 overflow-y-auto">
          {suggested.length > 0 && (
            <section className="flex flex-col gap-0.5">
              <h4 className="px-2 text-xs font-medium text-foreground/70">
                {t("ruleBuilder.commonFields")}
              </h4>
              <ul className="flex flex-col">{fieldButtons(suggested)}</ul>
            </section>
          )}
          {others.length > 0 && (
            <section className="flex flex-col gap-0.5">
              <h4 className="px-2 text-xs font-medium text-foreground/70">
                {t("ruleBuilder.flow.otherDetails")}
              </h4>
              <ul className="flex flex-col">{fieldButtons(others)}</ul>
            </section>
          )}
          {suggested.length + others.length === 0 && (
            <p role="status" className="px-2 text-xs text-foreground/70">
              {t("conditionRow.noFields")}
            </p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
