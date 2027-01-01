import { isCardCondition } from "./card-condition";
import {
  CARD_CONDITIONS,
  CARDMARKET_CONDITION_ACTIVITY_PREFIX,
  CARDMARKET_CONDITION_OF_US_CONDITION,
  CARDMARKET_CONDITION_TEXT_PATTERNS,
  CARDMARKET_CONDITIONS,
  CONDITION_SCALES,
  DEFAULT_CARD_CONDITION,
  DEFAULT_CONDITION_SCALE,
  US_CONDITION_OF_CARDMARKET_CONDITION,
} from "./constants/card-condition.constant";
import type {
  CardCondition,
  CardConditionFields,
  CardConditionGradeOption,
  CardConditionWriteRequest,
  CardmarketCondition,
  ConditionGradeLabels,
  ConditionGrades,
  ConditionScale,
} from "./interfaces/card-condition.interface";

export function isCardmarketCondition(value: unknown): value is CardmarketCondition {
  return CARDMARKET_CONDITIONS.includes(value as CardmarketCondition);
}

export function toCardmarketCondition(value: unknown): CardmarketCondition | null {
  return isCardmarketCondition(value) ? value : null;
}

export function isConditionScale(value: unknown): value is ConditionScale {
  return CONDITION_SCALES.includes(value as ConditionScale);
}

export function toConditionScale(value: unknown): ConditionScale {
  return isConditionScale(value) ? value : DEFAULT_CONDITION_SCALE;
}

export function usConditionOfCardmarketCondition(condition: CardmarketCondition): CardCondition {
  return US_CONDITION_OF_CARDMARKET_CONDITION[condition];
}

export function cardmarketConditionOfUsCondition(condition: CardCondition): CardmarketCondition {
  return CARDMARKET_CONDITION_OF_US_CONDITION[condition];
}

export function cardmarketConditionsOfUsCondition(condition: CardCondition): CardmarketCondition[] {
  return CARDMARKET_CONDITIONS.filter((grade) => US_CONDITION_OF_CARDMARKET_CONDITION[grade] === condition);
}

export function effectiveCardmarketCondition(copy: {
  condition?: string | null;
  cardmarketCondition?: string | null;
}): CardmarketCondition {
  if (isCardmarketCondition(copy.cardmarketCondition)) return copy.cardmarketCondition;
  return cardmarketConditionOfUsCondition(isCardCondition(copy.condition) ? copy.condition : DEFAULT_CARD_CONDITION);
}

export function conditionGradeOf(
  copy: { condition?: string | null; cardmarketCondition?: string | null },
  scale: ConditionScale,
): string {
  if (scale === "cardmarket") return effectiveCardmarketCondition(copy);
  return isCardCondition(copy.condition) ? copy.condition : DEFAULT_CARD_CONDITION;
}

export function conditionBadgeGrade(
  copy: { condition?: string | null; cardmarketCondition?: string | null },
  scale: ConditionScale,
): string | null {
  const grade = conditionGradeOf(copy, scale);
  return grade === DEFAULT_CARD_CONDITION ? null : grade;
}

export function conditionGradeOptions(scale: ConditionScale): CardConditionGradeOption[] {
  if (scale === "cardmarket")
    return CARDMARKET_CONDITIONS.map((grade) => ({
      value: grade,
      condition: usConditionOfCardmarketCondition(grade),
      cardmarketCondition: grade,
    }));
  return CARD_CONDITIONS.map((condition) => ({ value: condition, condition, cardmarketCondition: null }));
}

export function conditionFieldsOfGrade(grade: string, scale: ConditionScale): CardConditionFields | null {
  if (scale === "cardmarket") {
    if (!isCardmarketCondition(grade)) return null;
    return { condition: usConditionOfCardmarketCondition(grade), cardmarketCondition: grade };
  }
  return isCardCondition(grade) ? { condition: grade, cardmarketCondition: null } : null;
}

export function conditionRequestFields(fields: CardConditionFields): {
  condition: CardCondition;
  cardmarketCondition?: CardmarketCondition;
} {
  return fields.cardmarketCondition
    ? { condition: fields.condition, cardmarketCondition: fields.cardmarketCondition }
    : { condition: fields.condition };
}

export function resolveCardConditionWrite(
  request: CardConditionWriteRequest,
  stored: CardConditionFields | null,
  acceptsCardmarketConditions: boolean,
): CardConditionFields | null | undefined {
  const requested = acceptsCardmarketConditions ? request.cardmarketCondition : undefined;
  if (requested !== undefined && requested !== null) {
    if (!isCardmarketCondition(requested)) return null;
    return { condition: usConditionOfCardmarketCondition(requested), cardmarketCondition: requested };
  }
  if (request.condition === undefined) {
    return requested === null && stored?.cardmarketCondition
      ? { condition: stored.condition, cardmarketCondition: null }
      : undefined;
  }
  if (!isCardCondition(request.condition)) return null;
  if (requested === undefined && stored && stored.condition === request.condition)
    return { condition: request.condition, cardmarketCondition: stored.cardmarketCondition };
  return { condition: request.condition, cardmarketCondition: null };
}

export function cardmarketConditionFromText(value: string | null | undefined): CardmarketCondition | null {
  const text = value?.trim().replace(/[_-]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/\s+/g, " ");
  if (!text) return null;
  return CARDMARKET_CONDITION_TEXT_PATTERNS.find(({ pattern }) => pattern.test(text))?.condition ?? null;
}

export function conditionFieldsFromCardmarketText(value: string | null | undefined): CardConditionFields | null {
  const grade = cardmarketConditionFromText(value);
  return grade ? { condition: usConditionOfCardmarketCondition(grade), cardmarketCondition: grade } : null;
}

export function conditionActivityValue(copy: { condition: string; cardmarketCondition: string | null }): string {
  return isCardmarketCondition(copy.cardmarketCondition)
    ? `${CARDMARKET_CONDITION_ACTIVITY_PREFIX}${copy.cardmarketCondition}`
    : copy.condition;
}

export function conditionFieldsOfActivityValue(value: string): CardConditionFields | null {
  if (value.startsWith(CARDMARKET_CONDITION_ACTIVITY_PREFIX)) {
    const grade = value.slice(CARDMARKET_CONDITION_ACTIVITY_PREFIX.length);
    return isCardmarketCondition(grade)
      ? { condition: usConditionOfCardmarketCondition(grade), cardmarketCondition: grade }
      : null;
  }
  return isCardCondition(value) ? { condition: value, cardmarketCondition: null } : null;
}

export function newCopyConditionFields(
  request: CardConditionWriteRequest,
  acceptsCardmarketConditions: boolean,
): CardConditionFields {
  return (
    resolveCardConditionWrite(request, null, acceptsCardmarketConditions) ?? {
      condition: DEFAULT_CARD_CONDITION,
      cardmarketCondition: null,
    }
  );
}

export function conditionMultiplierLabel(
  condition: CardCondition,
  scale: ConditionScale,
  labels: ConditionGradeLabels,
): string {
  if (scale !== "cardmarket") return labels.tcgplayer(condition);
  return cardmarketConditionsOfUsCondition(condition).map(labels.cardmarket).join(", ");
}

export function conditionGradesFor(scale: ConditionScale, labels: ConditionGradeLabels): ConditionGrades {
  const labelOfGrade = (grade: string) => {
    if (scale === "cardmarket" && isCardmarketCondition(grade)) return labels.cardmarket(grade);
    if (scale === "tcgplayer" && isCardCondition(grade)) return labels.tcgplayer(grade);
    return grade;
  };
  return {
    scale,
    choices: conditionGradeOptions(scale).map((option) => ({
      value: option.value,
      label: labelOfGrade(option.value),
      fields: { condition: option.condition, cardmarketCondition: option.cardmarketCondition },
    })),
    gradeOf: (copy) => conditionGradeOf(copy, scale),
    labelOf: (copy) => labelOfGrade(conditionGradeOf(copy, scale)),
    labelOfGrade,
    fieldsOfGrade: (grade) => conditionFieldsOfGrade(grade, scale),
    facetOptions: (facets) => {
      const counts = new Map(
        ((scale === "cardmarket" ? facets?.cardmarketConditions : facets?.conditions) ?? []).map(
          ({ key, count }) => [key, count],
        ),
      );
      return conditionGradeOptions(scale)
        .filter((option) => counts.has(option.value))
        .map((option) => ({ key: option.value, label: labelOfGrade(option.value), count: counts.get(option.value) }));
    },
    activityLabel: (value) => {
      const fields = conditionFieldsOfActivityValue(value);
      return fields ? labelOfGrade(conditionGradeOf(fields, scale)) : value;
    },
  };
}
