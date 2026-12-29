import { SetCompletionFilterSelect } from "@/features/set-completion/components/set-completion-filter-select";
import { useSetCompletionParams } from "@/features/set-completion/api/use-set-completion-params";
import { SET_COMPLETION_GOAL_PARAM } from "@/lib/constants/set-completion";
import type { SetCompletionGoalSelectProps } from "@/lib/interfaces/set-completion";
import { SET_COMPLETION_GOALS } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function SetCompletionGoalSelect({ playsetSize }: SetCompletionGoalSelectProps) {
  const { t } = useTranslation("collections");
  const { goal, setParam } = useSetCompletionParams();
  if (playsetSize === null) return null;
  return (
    <SetCompletionFilterSelect
      label={t("setCompletion.goal.label")}
      value={goal}
      options={SET_COMPLETION_GOALS.map((option) => ({
        value: option,
        label: t(`setCompletion.goal.${option}`, { size: playsetSize }),
      }))}
      onChange={(next) => setParam(SET_COMPLETION_GOAL_PARAM, next === SET_COMPLETION_GOALS[0] ? null : next)}
    />
  );
}
