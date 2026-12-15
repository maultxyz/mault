import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { RuleFieldGroupSelectProps } from "@/lib/interfaces/bins";
import { ruleFieldGroupMembers } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function RuleFieldGroupSelect({
  condition,
  fieldDefinitions,
  onChange,
  className,
}: RuleFieldGroupSelectProps) {
  const { t } = useTranslation("bins");
  const members = ruleFieldGroupMembers(fieldDefinitions, condition.field);
  const current = members.find((member) => member.field === condition.field);
  const group = current?.ruleFieldGroup;
  if (!group) return null;

  return (
    <>
      <span className="flex min-h-8 items-center text-sm text-foreground/70">
        {t(`scanRuleFields.${group.key}With`)}
      </span>
      <Select
        value={condition.field}
        onValueChange={(field) => {
          if (field) onChange({ ...condition, field });
        }}
      >
        <SelectTrigger
          aria-label={t(`scanRuleFields.${group.key}ByLabel`)}
          className={className}
        >
          <SelectValue>{current.ruleFieldGroup?.optionLabel}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {members.map((member) => (
            <SelectItem key={member.field} value={member.field}>
              {member.ruleFieldGroup?.optionLabel}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  );
}
