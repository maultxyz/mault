import { sql, type SQL } from "drizzle-orm";
import {
  CARD_COLORLESS_FILTER_KEY,
  cardFilterableFields,
  completeCardFieldConditions,
  isoDateAsNumber,
  RULE_FALSE_TEXT_VALUES,
  RULE_TRUE_TEXT_VALUES,
  ruleDateValue,
  type BinCondition,
  type CardColorMatch,
  type FieldMeta,
} from "@magic-vault/shared";
import { CATALOG_CC_ALIAS_COLUMNS } from "./constants/saved-cards";
import {
  CARD_FIELD_FILTER_DATE_SQL_PATTERN,
  CARD_FIELD_FILTER_ISO_DATE_SQL_PATTERN,
  NUMERIC_PREFIX_SQL_PATTERN,
} from "./constants/collections";
import { pgTextArray } from "./sql-arrays";

function jsonPathSql(segments: string[]): SQL {
  return sql`${pgTextArray(segments)}::text[]`;
}

function textArraySql(values: string[]): SQL {
  return sql`${pgTextArray(values)}::text[]`;
}

export function cardFieldValueSql(path: string): SQL {
  const segments = path.split(".");
  const data = CATALOG_CC_ALIAS_COLUMNS.data;
  return sql`COALESCE(
    ${data} #> ${jsonPathSql(segments)},
    ${data} #> ${jsonPathSql(["card_faces", "0", ...segments])},
    cc.card #> ${jsonPathSql(["raw", ...segments])},
    cc.card #> ${jsonPathSql(["raw", "card_faces", "0", ...segments])},
    cc.card #> ${jsonPathSql(segments)}
  )`;
}

function normalizedTextSql(value: SQL): SQL {
  return sql`lower(btrim(COALESCE(${value} #>> '{}', '')))`;
}

function normalizedListSql(value: SQL): SQL {
  return sql`ARRAY(
    SELECT lower(btrim(element))
    FROM jsonb_array_elements_text(
      CASE jsonb_typeof(${value}) WHEN 'array' THEN ${value} WHEN 'null' THEN '[]'::jsonb ELSE jsonb_build_array(${value}) END
    ) AS element
    WHERE btrim(element) <> ''
  )`;
}

function itemCountSql(value: SQL): SQL {
  return sql`(CASE
    WHEN jsonb_typeof(${value}) = 'array' THEN jsonb_array_length(${value})
    WHEN ${genericNullishSql(value)} THEN 0
    ELSE 1
  END)`;
}

function genericNullishSql(value: SQL): SQL {
  return sql`(${value} IS NULL OR jsonb_typeof(${value}) = 'null' OR ${value} = '""'::jsonb OR ${value} = '[]'::jsonb)`;
}

function numericValueSql(value: SQL, missingCountsAsZero: boolean): SQL {
  const text = sql`btrim(${value} #>> '{}')`;
  const parsed = sql`(CASE jsonb_typeof(${value})
    WHEN 'number' THEN (${value} #>> '{}')::float8
    WHEN 'string' THEN CASE
      WHEN ${text} ~ ${CARD_FIELD_FILTER_ISO_DATE_SQL_PATTERN}::text THEN replace(left(${text}, 10), '-', '')::float8
      ELSE (substring(${text} from ${NUMERIC_PREFIX_SQL_PATTERN}::text))::float8
    END
  END)`;
  return missingCountsAsZero ? sql`COALESCE(${parsed}, 0)` : parsed;
}

function booleanValueSql(value: SQL): SQL {
  const text = sql`lower(btrim(${value} #>> '{}'))`;
  return sql`(CASE jsonb_typeof(${value})
    WHEN 'boolean' THEN ${value} #>> '{}'
    WHEN 'number' THEN CASE WHEN (${value} #>> '{}')::float8 = 0 THEN 'false' ELSE 'true' END
    WHEN 'string' THEN CASE
      WHEN ${text} = ANY(${textArraySql(RULE_TRUE_TEXT_VALUES)}) THEN 'true'
      WHEN ${text} = ANY(${textArraySql(RULE_FALSE_TEXT_VALUES)}) THEN 'false'
    END
  END)`;
}

function dateValueSql(value: SQL): SQL {
  const text = sql`btrim(${value} #>> '{}')`;
  return sql`(CASE
    WHEN jsonb_typeof(${value}) = 'string' AND ${text} ~ ${CARD_FIELD_FILTER_DATE_SQL_PATTERN}::text
    THEN replace(left(${text}, 10), '/', '-')
  END)`;
}

function normalizedConditionText(value: BinCondition["value"]): string {
  return String(value).trim().toLowerCase();
}

function normalizedConditionList(value: BinCondition["value"]): string[] | null {
  return Array.isArray(value) ? value.map(normalizedConditionText) : null;
}

function finiteNumber(value: BinCondition["value"]): number | null {
  if (Array.isArray(value)) return null;
  const number = isoDateAsNumber(value) ?? Number(value);
  return Number.isFinite(number) ? number : null;
}

function comparisonSql(left: SQL, operator: BinCondition["operator"], right: SQL): SQL | null {
  switch (operator) {
    case "equals":
      return sql`${left} = ${right}`;
    case "not_equals":
      return sql`${left} IS DISTINCT FROM ${right}`;
    case "gt":
      return sql`${left} > ${right}`;
    case "gte":
      return sql`${left} >= ${right}`;
    case "lt":
      return sql`${left} < ${right}`;
    case "lte":
      return sql`${left} <= ${right}`;
    default:
      return null;
  }
}

function typedNullishSql(meta: FieldMeta, value: SQL): SQL {
  if (meta.type === "numeric") return sql`${numericValueSql(value, false)} IS NULL`;
  if (meta.type === "boolean") return sql`${booleanValueSql(value)} IS NULL`;
  if (meta.type === "date") return sql`${dateValueSql(value)} IS NULL`;
  return genericNullishSql(value);
}

function scalarComparisonSql(meta: FieldMeta, value: SQL, condition: BinCondition): SQL | null {
  if (meta.type === "numeric") {
    const number = finiteNumber(condition.value);
    if (number === null) return null;
    const isEquality = condition.operator === "equals" || condition.operator === "not_equals";
    const missingCountsAsZero = !isEquality && !!meta.missingCountsAsZero;
    return comparisonSql(numericValueSql(value, missingCountsAsZero), condition.operator, sql`${number}::float8`);
  }
  if (meta.type === "date") {
    const date = Array.isArray(condition.value) ? null : ruleDateValue(String(condition.value));
    if (date === null) return null;
    return comparisonSql(dateValueSql(value), condition.operator, sql`${date}::text`);
  }
  if (meta.type === "boolean") {
    if (condition.operator !== "equals" && condition.operator !== "not_equals") return null;
    return comparisonSql(booleanValueSql(value), condition.operator, sql`${normalizedConditionText(condition.value)}::text`);
  }
  if (condition.operator !== "equals" && condition.operator !== "not_equals") return null;
  return comparisonSql(normalizedTextSql(value), condition.operator, sql`${normalizedConditionText(condition.value)}::text`);
}

function cardFieldConditionSql(meta: FieldMeta, condition: BinCondition): SQL {
  const value = cardFieldValueSql(meta.path);
  const text = normalizedTextSql(value);
  const conditionText = sql`${normalizedConditionText(condition.value)}::text`;
  const conditionList = normalizedConditionList(condition.value);
  const list = normalizedListSql(value);
  const never = sql`FALSE`;

  switch (condition.operator) {
    case "contains":
      return sql`strpos(${text}, ${conditionText}) > 0`;
    case "not_contains":
      return sql`strpos(${text}, ${conditionText}) = 0`;
    case "starts_with":
      return sql`starts_with(${text}, ${conditionText})`;
    case "ends_with":
      return sql`right(${text}, length(${conditionText})) = ${conditionText}`;
    case "is_null":
      return typedNullishSql(meta, value);
    case "is_not_null":
      return sql`NOT ${typedNullishSql(meta, value)}`;
    case "in":
    case "contains_any":
      return conditionList ? sql`${list} && ${textArraySql(conditionList)}` : never;
    case "not_in":
    case "contains_none":
      return conditionList ? sql`NOT (${list} && ${textArraySql(conditionList)})` : never;
    case "contains_all":
      return conditionList ? sql`${list} @> ${textArraySql(conditionList)}` : never;
    case "count_equals":
    case "count_gt":
    case "count_lt": {
      const count = finiteNumber(condition.value);
      if (count === null) return never;
      const comparison = condition.operator === "count_equals" ? sql`=` : condition.operator === "count_gt" ? sql`>` : sql`<`;
      return sql`${itemCountSql(value)} ${comparison} ${count}::float8`;
    }
    case "equals":
    case "not_equals":
      if (conditionList) {
        const sameSet = sql`(${list} @> ${textArraySql(conditionList)} AND ${list} <@ ${textArraySql(conditionList)})`;
        return condition.operator === "equals" ? sameSet : sql`NOT ${sameSet}`;
      }
      return scalarComparisonSql(meta, value, condition) ?? never;
    default:
      return scalarComparisonSql(meta, value, condition) ?? never;
  }
}

export function usableCardFieldConditions(
  conditions: BinCondition[] | undefined,
  fieldDefinitions: FieldMeta[],
): { meta: FieldMeta; condition: BinCondition }[] {
  const filterable = cardFilterableFields(fieldDefinitions);
  return completeCardFieldConditions(conditions).flatMap((condition) => {
    const meta = filterable.find((field) => field.field === condition.field);
    if (!meta || !meta.operators.some((operator) => operator.value === condition.operator)) return [];
    return [{ meta, condition }];
  });
}

export function cardFieldConditionsSql(
  conditions: BinCondition[] | undefined,
  fieldDefinitions: FieldMeta[],
): SQL | null {
  const usable = usableCardFieldConditions(conditions, fieldDefinitions);
  if (usable.length === 0) return null;
  return sql.join(
    usable.map(({ meta, condition }) => sql`(${cardFieldConditionSql(meta, condition)})`),
    sql` AND `,
  );
}

export function cardColorCountsSql(source: SQL): SQL {
  return sql`
    SELECT color AS key, count(*)::int AS count
    FROM ${source}, jsonb_array_elements_text(
      CASE
        WHEN jsonb_array_length(COALESCE(colors, '[]'::jsonb)) = 0
        THEN jsonb_build_array(${CARD_COLORLESS_FILTER_KEY}::text)
        ELSE colors
      END
    ) AS color
    GROUP BY color
  `;
}

export function cardColorFilterSql(colors: string[], match: CardColorMatch, colorIdentity: SQL): SQL {
  const identity = sql`COALESCE(${colorIdentity}, '[]'::jsonb)`;
  const named = colors.filter((color) => color !== CARD_COLORLESS_FILTER_KEY);
  const includesColorless = colors.includes(CARD_COLORLESS_FILTER_KEY);
  const colorless = sql`jsonb_array_length(${identity}) = 0`;
  const namedColors = textArraySql(named);
  const onlyNamedColors = sql`NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements_text(${identity}) AS identity_color
    WHERE identity_color <> ALL(${namedColors})
  )`;

  if (match === "atMost") return onlyNamedColors;

  const parts: SQL[] = [];
  if (includesColorless) parts.push(colorless);
  if (named.length > 0) {
    if (match === "any") parts.push(sql`jsonb_exists_any(${identity}, ${namedColors})`);
    if (match === "all") parts.push(sql`jsonb_exists_all(${identity}, ${namedColors})`);
    if (match === "exactly") parts.push(sql`(jsonb_exists_all(${identity}, ${namedColors}) AND ${onlyNamedColors})`);
  }
  return parts.length > 0 ? sql`(${sql.join(parts, sql` OR `)})` : sql`FALSE`;
}
