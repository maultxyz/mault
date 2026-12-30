import { storableDeprecatedDefaultFields, type Game } from "@magic-vault/shared";

export function deprecatedDefaultFieldsOf(value: unknown): Pick<Game, "deprecatedDefaultFields"> {
  const deprecatedDefaultFields = storableDeprecatedDefaultFields(value);
  return deprecatedDefaultFields.length > 0 ? { deprecatedDefaultFields } : {};
}
