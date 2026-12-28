import { cardFilterableFields } from "./card-filters";
import { CARD_FIELD_FACET_HIDDEN_FIELDS } from "./constants/collection-cards.constant";
import type {
  CardFieldFacetKind,
  CardFieldFacetValue,
} from "./interfaces/collection-cards.interface";
import type { BinCondition, ConditionOperator, FieldMeta } from "./interfaces/sort-bins.interface";

export function cardFieldFacetKind(field: FieldMeta): CardFieldFacetKind {
  if (field.type === "boolean") return "yesNo";
  if (field.type === "numeric" || field.type === "date") return "range";
  if ((field.type === "enum" || field.type === "set") && (field.options?.length ?? 0) > 0) return "options";
  return "text";
}

export function cardFieldFacetFields(fieldDefinitions: FieldMeta[]): FieldMeta[] {
  return cardFilterableFields(fieldDefinitions)
    .filter((field) => !CARD_FIELD_FACET_HIDDEN_FIELDS.includes(field.field))
    .sort((left, right) => left.label.localeCompare(right.label));
}

function textOperator(field: FieldMeta): ConditionOperator {
  if (field.type === "enum") return "equals";
  if (field.type === "set") return "contains_any";
  return "contains";
}

function facetCondition(field: FieldMeta, operator: ConditionOperator, value: BinCondition["value"]): BinCondition {
  return { id: `${field.field}:${operator}`, field: field.field, operator, value };
}

function conditionText(condition: BinCondition | undefined): string {
  if (!condition) return "";
  return Array.isArray(condition.value) ? (condition.value[0] ?? "") : String(condition.value);
}

export function readCardFieldFacet(conditions: BinCondition[] | undefined, field: FieldMeta): CardFieldFacetValue {
  const own = (conditions ?? []).filter((condition) => condition.field === field.field);
  const find = (operator: ConditionOperator) => own.find((condition) => condition.operator === operator);
  const kind = cardFieldFacetKind(field);
  if (kind === "options") {
    const condition = find("in") ?? find("contains_any") ?? find("contains_all");
    return {
      kind,
      values: Array.isArray(condition?.value) ? condition.value : [],
      matchesAll: condition?.operator === "contains_all",
    };
  }
  if (kind === "range") {
    const min = find("gte");
    const max = find("lte");
    return {
      kind,
      min: min ? String(min.value) : null,
      max: max ? String(max.value) : null,
    };
  }
  if (kind === "yesNo") {
    const value = find("equals")?.value;
    return { kind, value: value === "true" || value === "false" ? value : null };
  }
  return { kind, text: conditionText(find(textOperator(field))) };
}

function rangeBound(field: FieldMeta, text: string | null): string | number | null {
  const trimmed = text?.trim() ?? "";
  if (trimmed === "") return null;
  if (field.type === "date") return trimmed;
  const number = Number(trimmed);
  return Number.isFinite(number) ? number : null;
}

function facetConditions(field: FieldMeta, value: CardFieldFacetValue): BinCondition[] {
  if (value.kind === "options") {
    if (value.values.length === 0) return [];
    const operator = field.type === "set" ? (value.matchesAll ? "contains_all" : "contains_any") : "in";
    return [facetCondition(field, operator, value.values)];
  }
  if (value.kind === "range") {
    const min = rangeBound(field, value.min);
    const max = rangeBound(field, value.max);
    return [
      ...(min === null ? [] : [facetCondition(field, "gte", min)]),
      ...(max === null ? [] : [facetCondition(field, "lte", max)]),
    ];
  }
  if (value.kind === "yesNo") {
    return value.value === null ? [] : [facetCondition(field, "equals", value.value)];
  }
  const text = value.text.trim();
  if (text === "") return [];
  const operator = textOperator(field);
  return [facetCondition(field, operator, operator === "contains_any" ? [text] : text)];
}

export function withCardFieldFacet(
  conditions: BinCondition[] | undefined,
  field: FieldMeta,
  value: CardFieldFacetValue,
): BinCondition[] {
  return [
    ...(conditions ?? []).filter((condition) => condition.field !== field.field),
    ...facetConditions(field, value),
  ];
}

export function isCardFieldFacetActive(value: CardFieldFacetValue): boolean {
  if (value.kind === "options") return value.values.length > 0;
  if (value.kind === "range") return value.min !== null || value.max !== null;
  if (value.kind === "yesNo") return value.value !== null;
  return value.text.trim() !== "";
}
