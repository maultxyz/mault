import { buildFieldDefinition } from "@magic-vault/shared";
import type { GameFormValues } from "@/schemas/games.schema";
import type {
  FieldMeta,
  FieldRenames,
  Game,
  GameInput,
} from "@magic-vault/shared";

export function toGameFormValues(game?: Game | null): GameFormValues {
  if (!game) {
    return {
      key: "",
      name: "",
      apiDocsUrl: "",
      cardThickness: null,
      isActive: true,
      fieldDefinitions: [],
      deprecatedDefaultFields: [],
    };
  }
  return {
    key: game.key,
    name: game.name,
    apiDocsUrl: game.apiDocsUrl ?? "",
    cardThickness: game.cardThickness ?? null,
    isActive: game.isActive,
    fieldDefinitions: game.fieldDefinitions.map((f) => ({
      field: f.field,
      label: f.label,
      type: f.type,
      path: f.path,
      optionsText: f.options?.map((o) => o.value).join(", ") ?? "",
      missingCountsAsZero: f.missingCountsAsZero ?? false,
      isDeprecated: f.isDeprecated ?? false,
      originalField: f.field,
    })),
    deprecatedDefaultFields: game.deprecatedDefaultFields ?? [],
  };
}

export function toFieldRenames(
  values: GameFormValues["fieldDefinitions"],
): FieldRenames {
  const renames: FieldRenames = {};
  for (const f of values) {
    const field = f.field.trim();
    if (f.originalField && f.originalField !== field) {
      renames[f.originalField] = field;
    }
  }
  return renames;
}

export function toFieldDefinitions(
  values: GameFormValues["fieldDefinitions"],
): FieldMeta[] {
  return values.map((f) => {
    const options = f.optionsText
      ?.split(",")
      .map((v) => v.trim())
      .filter(Boolean)
      .map((v) => ({
        value: v,
        label: v.charAt(0).toUpperCase() + v.slice(1),
      }));

    return buildFieldDefinition({
      field: f.field.trim(),
      label: f.label.trim(),
      type: f.type,
      path: f.path.trim(),
      options,
      missingCountsAsZero: f.missingCountsAsZero,
      isDeprecated: f.isDeprecated,
    });
  });
}

export function toGameInput(values: GameFormValues): GameInput {
  return {
    key: values.key,
    name: values.name,
    apiDocsUrl: values.apiDocsUrl || null,
    cardThickness: values.cardThickness,
    isActive: values.isActive,
    fieldDefinitions: toFieldDefinitions(values.fieldDefinitions),
    deprecatedDefaultFields: values.deprecatedDefaultFields,
  };
}
