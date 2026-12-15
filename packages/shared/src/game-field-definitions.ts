import {
  BOOLEAN_FIELD_OPTIONS,
  DEFAULT_OPERATORS_BY_FIELD_TYPE,
  RULE_BOOLEAN_FALSE_VALUE,
  RULE_BOOLEAN_TRUE_VALUE,
} from "./constants/games.constant";
import { RULE_DATE_PATTERN, RULE_FALSE_TEXT_VALUES, RULE_TRUE_TEXT_VALUES } from "./constants/sort-bins.constant";
import type { FieldMeta, FieldOption, FieldType } from "./interfaces/sort-bins.interface";

export function buildFieldDefinition(definition: {
  field: string;
  label: string;
  type: FieldType;
  path: string;
  options?: FieldOption[];
  missingCountsAsZero?: boolean;
  isDeprecated?: boolean;
}): FieldMeta {
  const options =
    definition.type === "boolean"
      ? BOOLEAN_FIELD_OPTIONS
      : definition.type === "date"
        ? undefined
        : definition.options;
  const keepsMissingCountsAsZero = definition.type === "numeric" && definition.missingCountsAsZero !== undefined;
  return {
    field: definition.field,
    label: definition.label,
    type: definition.type,
    path: definition.path,
    operators: DEFAULT_OPERATORS_BY_FIELD_TYPE[definition.type],
    ...(options?.length ? { options } : {}),
    ...(keepsMissingCountsAsZero ? { missingCountsAsZero: definition.missingCountsAsZero } : {}),
    ...(definition.isDeprecated !== undefined ? { isDeprecated: definition.isDeprecated } : {}),
  };
}

export function withStoredMissingCountsAsZero(
  incoming: FieldMeta[],
  stored: FieldMeta[],
  fieldRenames: Record<string, string>,
  acceptsChanges: boolean,
): FieldMeta[] {
  const storedByCurrentKey = new Map(stored.map((definition) => [fieldRenames[definition.field] ?? definition.field, definition]));
  return incoming.map((definition) => {
    const { missingCountsAsZero: requested, ...rest } = definition;
    const storedValue = storedByCurrentKey.get(definition.field)?.missingCountsAsZero;
    const value = acceptsChanges && requested !== undefined ? requested : storedValue;
    return definition.type === "numeric" && value !== undefined ? { ...rest, missingCountsAsZero: value } : rest;
  });
}

export function withStoredRuleFieldDeprecation(
  incoming: FieldMeta[],
  stored: FieldMeta[],
  fieldRenames: Record<string, string>,
  acceptsChanges: boolean,
): FieldMeta[] {
  const storedByCurrentKey = new Map(stored.map((definition) => [fieldRenames[definition.field] ?? definition.field, definition]));
  return incoming.map((definition) => {
    const { isDeprecated: requested, ...rest } = definition;
    const storedValue = storedByCurrentKey.get(definition.field)?.isDeprecated;
    const isDeprecated = acceptsChanges && requested !== undefined ? requested : storedValue;
    return isDeprecated ? { ...rest, isDeprecated: true } : rest;
  });
}

export function withoutRuleFieldDeprecation(fieldDefinitions: FieldMeta[]): FieldMeta[] {
  if (!fieldDefinitions.some((definition) => definition.isDeprecated)) return fieldDefinitions;
  return fieldDefinitions.map(({ isDeprecated: _isDeprecated, ...definition }) => definition);
}

export function offeredRuleFields(fieldDefinitions: FieldMeta[], currentField?: string): FieldMeta[] {
  const offered = fieldDefinitions.filter((definition) => !definition.isDeprecated || definition.field === currentField);
  const currentGroupKey = offered.find((definition) => definition.field === currentField)?.ruleFieldGroup?.key;
  const shownGroups = new Set<string>();
  return offered.flatMap((definition) => {
    const group = definition.ruleFieldGroup;
    if (!group) return [definition];
    const isRepresentative =
      group.key === currentGroupKey ? definition.field === currentField : !shownGroups.has(group.key);
    if (!isRepresentative) return [];
    shownGroups.add(group.key);
    return [{ ...definition, label: group.label }];
  });
}

export function ruleFieldGroupMembers(fieldDefinitions: FieldMeta[], field: string): FieldMeta[] {
  const groupKey = fieldDefinitions.find((definition) => definition.field === field)?.ruleFieldGroup?.key;
  return groupKey
    ? fieldDefinitions.filter((definition) => definition.ruleFieldGroup?.key === groupKey && !definition.isDeprecated)
    : [];
}

export function ruleBooleanValue(value: unknown): typeof RULE_BOOLEAN_TRUE_VALUE | typeof RULE_BOOLEAN_FALSE_VALUE | null {
  if (typeof value === "boolean") return value ? RULE_BOOLEAN_TRUE_VALUE : RULE_BOOLEAN_FALSE_VALUE;
  if (typeof value === "number") return value === 0 ? RULE_BOOLEAN_FALSE_VALUE : RULE_BOOLEAN_TRUE_VALUE;
  if (typeof value !== "string") return null;
  const text = value.trim().toLowerCase();
  if (RULE_TRUE_TEXT_VALUES.includes(text)) return RULE_BOOLEAN_TRUE_VALUE;
  if (RULE_FALSE_TEXT_VALUES.includes(text)) return RULE_BOOLEAN_FALSE_VALUE;
  return null;
}

export function ruleDateValue(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const match = RULE_DATE_PATTERN.exec(value.trim());
  return match ? `${match[1]}-${match[2]}-${match[3]}` : null;
}
