import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import {
  formatRuleGroup,
  formatRuleGroupSentences,
} from "@/features/bins/lib/rule-format";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { SORTING_RULES_BUILDER_FLAG } from "@/lib/constants/bins";
import { BinRuleGroup } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function RuleSummary({ rules }: { rules: BinRuleGroup }) {
  const { t } = useTranslation("bins");
  const { ruleFieldDefinitions } = useBinConfigs();
  const usesSentences = useFeatureFlag(SORTING_RULES_BUILDER_FLAG);

  if (usesSentences && rules.conditions.length > 0) {
    const sentences = formatRuleGroupSentences(rules, ruleFieldDefinitions, t);
    const joiner = t(
      rules.combinator === "and" ? "ruleBuilder.joinAll" : "ruleBuilder.joinAny",
    ).trim();
    return (
      <ul className="flex flex-col gap-0.5 text-xs text-foreground/70">
        {sentences.map((sentence, index) => (
          <li key={index} className="line-clamp-2 wrap-break-words">
            {index > 0 ? `${joiner} ${sentence}` : sentence}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <p className="text-xs line-clamp-3 wrap-break-words text-foreground/70 truncate">
      {formatRuleGroup(rules, ruleFieldDefinitions, t)}
    </p>
  );
}
