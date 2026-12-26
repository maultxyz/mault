import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, View } from "react-native";
import {
  BOOLEAN_FIELD_OPTIONS,
  CONDITION_VALUE_NUMERIC_MAX,
  CONDITION_STRING_MAX_LENGTH,
  COUNT_OPERATORS,
  defaultRuleOperator,
  isScanRuleField,
  offeredRuleFields,
  ruleBuilderFields,
  ruleBuilderOperators,
  ruleDateValue,
  ruleFieldGroupMembers,
  type BinCondition,
  type ConditionOperator,
  type FieldMeta,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { InputRevealingScrollView } from "@/components/ui/input-revealing-scroll-view";
import { ListRow } from "@/components/ui/list-row";
import { SearchInput } from "@/components/ui/search-input";
import { SectionHeader } from "@/components/ui/section-header";
import { Sheet } from "@/components/ui/sheet";
import { defaultValueFor, isConditionComplete, isMultiValue, needsValue, sortFields } from "@/features/rules/lib/rules";
import { useTheme } from "@/hooks/use-theme";
import { CONDITION_SHEET_MAX_HEIGHT_RATIO, NUMERIC_INPUT_PATTERN, RULE_DATE_INPUT_MAX_LENGTH } from "@/lib/constants/rules";
import { CONTROL_RADIUS, SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import { BUTTON_HEIGHTS, MIN_TOUCH_TARGET } from "@/lib/constants/ui";
import type { ConditionSheetProps, ConditionSheetStep } from "@/lib/interfaces/rules";

export function ConditionSheet({
  condition,
  isNew,
  fieldDefinitions,
  freeformOptions,
  usesBuilder = false,
  onSave,
  onRemove,
  onClose,
}: ConditionSheetProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const [draft, setDraft] = useState<BinCondition | null>(condition);
  const [step, setStep] = useState<ConditionSheetStep>(isNew ? "field" : "details");
  const [fieldQuery, setFieldQuery] = useState("");
  const [freeformText, setFreeformText] = useState("");
  const [numericText, setNumericText] = useState("");
  const [moreOperatorsOpen, setMoreOperatorsOpen] = useState(false);

  useEffect(() => {
    setDraft(condition);
    setStep(isNew ? "field" : "details");
    setFieldQuery("");
    setMoreOperatorsOpen(false);
    setFreeformText(condition && Array.isArray(condition.value) ? condition.value.join(", ") : "");
    setNumericText(condition && !Array.isArray(condition.value) ? String(condition.value) : "");
  }, [condition, isNew]);

  const savedField = isNew ? undefined : condition?.field;
  const fields = useMemo(
    () => sortFields(offeredRuleFields(fieldDefinitions, savedField)),
    [fieldDefinitions, savedField],
  );
  const query = fieldQuery.trim().toLowerCase();
  const shownFields = query ? fields.filter((f) => f.label.toLowerCase().includes(query)) : fields;
  const builderFields = useMemo(
    () => ruleBuilderFields(fieldDefinitions, savedField),
    [fieldDefinitions, savedField],
  );
  const groupsFields = usesBuilder && !query && builderFields.suggested.length > 0;
  const meta = draft ? fieldDefinitions.find((f) => f.field === draft.field) : undefined;
  const builderOperators = usesBuilder && meta && draft ? ruleBuilderOperators(meta, draft.operator) : null;
  const shownOperators = builderOperators
    ? [...builderOperators.common, ...(moreOperatorsOpen ? builderOperators.more : [])].map((option) => ({
        value: option.value,
        label: t(`rules.builder.operators.${option.labelKey}`),
      }))
    : (meta?.operators ?? []);
  const multi = draft ? isMultiValue(meta, draft.operator) : false;
  const count = !!draft && COUNT_OPERATORS.includes(draft.operator);
  const options =
    meta?.type === "boolean"
      ? (meta.options ?? BOOLEAN_FIELD_OPTIONS)
      : meta && (meta.type === "enum" || meta.type === "set")
        ? (meta.options ?? null)
        : null;
  const freeform =
    !!draft && freeformOptions && meta?.type !== "boolean" && !isScanRuleField(draft.field, fieldDefinitions);
  const hasInvalidDate =
    !!draft && meta?.type === "date" && needsValue(draft.operator) && ruleDateValue(draft.value) === null;
  const sortedOptions = useMemo(() => (options ? [...options].sort((a, b) => a.label.localeCompare(b.label)) : []), [options]);
  const values = draft && Array.isArray(draft.value) ? draft.value : [];
  const fieldGroup = meta?.ruleFieldGroup;
  const fieldGroupMembers = useMemo(
    () => (draft ? ruleFieldGroupMembers(fieldDefinitions, draft.field) : []),
    [draft, fieldDefinitions],
  );

  const chooseField = (field: string) => {
    if (!draft) return;
    const nextMeta = fieldDefinitions.find((f) => f.field === field);
    const operator: ConditionOperator =
      usesBuilder && nextMeta ? defaultRuleOperator(nextMeta) : (nextMeta?.operators[0]?.value ?? "equals");
    setMoreOperatorsOpen(false);
    setFreeformText("");
    setNumericText("");
    setDraft({ ...draft, field, operator, value: defaultValueFor(nextMeta, operator) });
    setStep("details");
  };

  const renderFieldRow = (field: FieldMeta) => (
    <ListRow
      key={field.field}
      title={field.label}
      subtitle={field.unavailableReason ?? (field.isDeprecated ? t("rules.deprecatedField") : undefined)}
      disabled={!!field.unavailableReason}
      selected={!isNew && draft?.field === field.field ? true : undefined}
      onPress={() => chooseField(field.field)}
    />
  );

  const chooseOperator = (operator: ConditionOperator) => {
    if (!draft) return;
    const switchesShape = isMultiValue(meta, operator) !== multi || COUNT_OPERATORS.includes(operator) !== count;
    if (switchesShape) {
      setFreeformText("");
      setNumericText("");
    }
    setDraft({ ...draft, operator, value: switchesShape ? defaultValueFor(meta, operator) : draft.value });
  };

  const toggleOption = (value: string) => {
    if (!draft) return;
    if (multi) {
      setDraft({ ...draft, value: values.includes(value) ? values.filter((v) => v !== value) : [...values, value] });
      return;
    }
    setDraft({ ...draft, value });
  };

  const renderValue = () => {
    if (!draft || !meta || !needsValue(draft.operator)) return null;
    if (options && freeform && multi && !count) {
      return (
        <Input
          accessibilityLabel={meta.label}
          value={freeformText}
          placeholder={t("rules.freeformPlaceholder")}
          onChangeText={(text) => {
            setFreeformText(text);
            setDraft({
              ...draft,
              value: text
                .split(",")
                .map((part) => part.trim())
                .filter(Boolean),
            });
          }}
        />
      );
    }
    if (options && !freeform && !count) {
      return (
        <View style={{ marginHorizontal: -SCREEN_GUTTER }}>
          {sortedOptions.map((option) => (
            <ListRow
              key={option.value}
              title={option.label}
              selected={multi ? values.includes(option.value) : String(draft.value) === option.value}
              onPress={() => toggleOption(option.value)}
            />
          ))}
        </View>
      );
    }
    if (meta.type === "date" && !count) {
      return (
        <Input
          accessibilityLabel={meta.label}
          keyboardType="numbers-and-punctuation"
          maxLength={RULE_DATE_INPUT_MAX_LENGTH}
          placeholder={t("rules.datePlaceholder")}
          value={String(draft.value)}
          onChangeText={(text) => setDraft({ ...draft, value: text.trim() })}
        />
      );
    }
    if (meta.type === "numeric" || count) {
      return (
        <Input
          accessibilityLabel={meta.label}
          keyboardType="decimal-pad"
          placeholder="0"
          value={numericText}
          onChangeText={(raw) => {
            const text = raw.replace(",", ".");
            if (text !== "" && !NUMERIC_INPUT_PATTERN.test(text)) return;
            setNumericText(text);
            const parsed = Number(text);
            setDraft({
              ...draft,
              value: text === "" || text === "." || text === "-" ? "" : Math.min(parsed, CONDITION_VALUE_NUMERIC_MAX),
            });
          }}
        />
      );
    }
    return (
      <Input
        accessibilityLabel={meta.label}
        maxLength={CONDITION_STRING_MAX_LENGTH}
        placeholder={t("rules.valuePlaceholder")}
        value={String(draft.value)}
        onChangeText={(text) => setDraft({ ...draft, value: text })}
      />
    );
  };

  const title =
    step === "field"
      ? t("rules.chooseField")
      : step === "fieldGroup" && fieldGroup
        ? t(`rules.scanRuleFields.${fieldGroup.key}ByLabel`)
        : isNew
          ? t("rules.newCondition")
          : t("rules.editCondition");

  return (
    <Sheet
      visible={!!condition}
      onClose={onClose}
      title={title}
      maxHeightRatio={CONDITION_SHEET_MAX_HEIGHT_RATIO}
      scrollable={false}
      footer={
        step === "fieldGroup" || (step === "field" && !isNew) ? (
          <Button variant="secondary" label={t("common.back")} onPress={() => setStep("details")} />
        ) : undefined
      }
      headerAction={
        onRemove && step === "details" ? (
          <IconButton icon="trash" size={MIN_TOUCH_TARGET} variant="plain" accessibilityLabel={t("rules.removeCondition")} onPress={onRemove} />
        ) : null
      }
    >
      {step === "field" ? (
        <View style={{ flexShrink: 1, gap: SPACING.sm }}>
          <View style={{ paddingHorizontal: SCREEN_GUTTER }}>
            <SearchInput
              value={fieldQuery}
              onChangeText={setFieldQuery}
              placeholder={t("rules.searchFields")}
              accessibilityLabel={t("rules.searchFields")}
            />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled">
            {groupsFields ? (
              <View style={{ paddingHorizontal: SCREEN_GUTTER }}>
                <SectionHeader title={t("rules.builder.commonFields")} />
              </View>
            ) : null}
            {(groupsFields ? builderFields.suggested : shownFields).map(renderFieldRow)}
            {groupsFields && builderFields.others.length > 0 ? (
              <View style={{ paddingHorizontal: SCREEN_GUTTER, paddingTop: SPACING.md }}>
                <SectionHeader title={t("rules.builder.allFields")} />
              </View>
            ) : null}
            {groupsFields ? builderFields.others.map(renderFieldRow) : null}
            {shownFields.length === 0 ? (
              <AppText tone="secondary" style={{ paddingHorizontal: SCREEN_GUTTER, paddingVertical: SPACING.sm }}>
                {t("rules.noFieldMatches")}
              </AppText>
            ) : null}
          </ScrollView>
        </View>
      ) : step === "fieldGroup" && draft ? (
        <ScrollView keyboardShouldPersistTaps="handled">
          {fieldGroupMembers.map((member) => (
            <ListRow
              key={member.field}
              title={member.ruleFieldGroup?.optionLabel ?? member.label}
              selected={draft.field === member.field}
              onPress={() => {
                setDraft({ ...draft, field: member.field });
                setStep("details");
              }}
            />
          ))}
        </ScrollView>
      ) : draft ? (
        <>
          <InputRevealingScrollView
            style={{ flexShrink: 1 }}
            contentContainerStyle={{ paddingHorizontal: SCREEN_GUTTER, gap: SPACING.lg, paddingBottom: SPACING.lg }}
          >
            <View style={{ marginHorizontal: -SCREEN_GUTTER }}>
              <ListRow
                title={t("rules.field")}
                value={fieldGroup?.label ?? meta?.label ?? draft.field}
                onPress={() => setStep("field")}
              />
              {fieldGroup ? (
                <ListRow
                  title={t(`rules.scanRuleFields.${fieldGroup.key}ByLabel`)}
                  value={fieldGroup.optionLabel}
                  onPress={() => setStep("fieldGroup")}
                />
              ) : null}
            </View>
            {meta?.isDeprecated ? (
              <AppText size="sm" tone="secondary">
                {t("rules.deprecatedFieldHint")}
              </AppText>
            ) : null}
            {meta ? (
              <View style={{ gap: SPACING.sm }}>
                <AppText size="sm" tone="secondary" weight="medium">
                  {t("rules.operator")}
                </AppText>
                <View
                  accessibilityRole="radiogroup"
                  accessibilityLabel={t("rules.operator")}
                  style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm }}
                >
                  {shownOperators.map((op) => {
                    const active = op.value === draft.operator;
                    return (
                      <Pressable
                        key={op.value}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: active }}
                        hitSlop={{
                          top: (MIN_TOUCH_TARGET - BUTTON_HEIGHTS.sm) / 2,
                          bottom: (MIN_TOUCH_TARGET - BUTTON_HEIGHTS.sm) / 2,
                        }}
                        onPress={() => chooseOperator(op.value)}
                        style={({ pressed }) => ({
                          paddingHorizontal: SPACING.md + 2,
                          paddingVertical: SPACING.xs,
                          minHeight: BUTTON_HEIGHTS.sm,
                          justifyContent: "center",
                          borderRadius: CONTROL_RADIUS,
                          borderWidth: 1,
                          borderColor: active ? colors.primarySelected : colors.border,
                          backgroundColor: active ? colors.primarySelected : pressed ? colors.muted : colors.background,
                        })}
                      >
                        <AppText size="sm" weight="medium" style={{ color: active ? colors.primaryText : colors.foreground }}>
                          {op.label}
                        </AppText>
                      </Pressable>
                    );
                  })}
                </View>
                {builderOperators && builderOperators.more.length > 0 ? (
                  <View style={{ alignSelf: "flex-start" }}>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={moreOperatorsOpen ? "collapse" : "expand"}
                      label={moreOperatorsOpen ? t("rules.builder.fewerOperators") : t("rules.builder.moreOperators")}
                      onPress={() => setMoreOperatorsOpen((open) => !open)}
                    />
                  </View>
                ) : null}
              </View>
            ) : null}
            {meta && needsValue(draft.operator) ? (
              <View style={{ gap: SPACING.sm }}>
                <AppText size="sm" tone="secondary" weight="medium">
                  {t("rules.value")}
                </AppText>
                {renderValue()}
              </View>
            ) : null}
          </InputRevealingScrollView>
          <View style={{ paddingHorizontal: SCREEN_GUTTER, paddingTop: SPACING.sm, gap: SPACING.sm }}>
            {hasInvalidDate && typeof draft.value === "string" && draft.value.trim() !== "" ? (
              <AppText size="xs" tone="destructive" accessibilityRole="alert">
                {t("rules.invalidDate")}
              </AppText>
            ) : null}
            <Button size="lg" label={t("common.done")} disabled={!isConditionComplete(draft) || hasInvalidDate} onPress={() => onSave(draft)} />
          </View>
        </>
      ) : null}
    </Sheet>
  );
}
