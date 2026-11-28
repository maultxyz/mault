import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { CARD_CONDITIONS } from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { SectionHeader } from "@/components/ui/section-header";
import { SwitchRow } from "@/components/ui/switch-row";
import { Sheet } from "@/components/ui/sheet";
import { FilterChip } from "@/features/collections/components/filter-chip";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { SPACING } from "@/lib/constants/theme";
import type { ScanOptionsSheetProps } from "@/lib/interfaces/scanner";

export function ScanOptionsSheet({
  visible,
  running,
  autoFeed,
  onAutoFeedChange,
  allowDuplicates,
  onAllowDuplicatesChange,
  handScan,
  onHandScanChange,
  handScanBins,
  onHandScanBinsChange,
  hasBinPreset,
  sortsCards,
  removeMode,
  onRemoveModeChange,
  presetName,
  showPreset,
  cameraName,
  showCamera,
  foilTypes,
  forcedFoilType,
  onForcedFoilTypeChange,
  setName,
  scanCondition,
  onScanConditionChange,
  onChoosePreset,
  onChooseCamera,
  onChooseSet,
  onShowTips,
  onClose,
}: ScanOptionsSheetProps) {
  const { t } = useTranslation();
  const sorter = useSorter();

  return (
    <Sheet visible={visible} onClose={onClose} title={t("scan.options.title")} contentContainerStyle={{ gap: SPACING.lg }}>
      <ListGroup>
        <ListRow icon="filter" title={t("scan.options.set")} value={setName} onPress={onChooseSet} />
        {showCamera ? (
          <ListRow
            icon="camera"
            title={t("scan.options.camera")}
            value={cameraName ?? t("scan.options.chooseCamera")}
            disabled={running}
            onPress={onChooseCamera}
          />
        ) : null}
      </ListGroup>
      <View style={{ gap: SPACING.sm }}>
        <AppText size="sm" weight="semibold" accessibilityRole="header">
          {t("scan.options.condition")}
        </AppText>
        <View accessibilityRole="radiogroup" style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm }}>
          {CARD_CONDITIONS.map((condition) => (
            <FilterChip
              key={condition}
              label={condition}
              accessibilityLabel={t(`cardDetail.conditions.${condition}`)}
              selectionRole="radio"
              selected={scanCondition === condition}
              onPress={() => onScanConditionChange(condition)}
            />
          ))}
        </View>
      </View>
      {foilTypes.length > 0 ? (
        <View style={{ gap: SPACING.sm }}>
          <AppText size="sm" weight="semibold" accessibilityRole="header">
            {t("scan.options.foilType")}
          </AppText>
          <View accessibilityRole="radiogroup" style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm }}>
            <FilterChip
              label={t("scan.options.notFoil")}
              selectionRole="radio"
              selected={forcedFoilType === null}
              onPress={() => onForcedFoilTypeChange(null)}
            />
            {foilTypes.map((foilType) => (
              <FilterChip
                key={foilType}
                label={foilType}
                selectionRole="radio"
                selected={forcedFoilType === foilType}
                onPress={() => onForcedFoilTypeChange(foilType)}
              />
            ))}
          </View>
        </View>
      ) : null}
      <View style={{ gap: SPACING.sm }}>
        {!sorter.isReady ? (
          <SwitchRow
            title={t("scan.options.handScan")}
            description={t("scan.options.handScanDescription")}
            value={handScan}
            onValueChange={onHandScanChange}
          />
        ) : null}
        {!sorter.isReady && sortsCards ? (
          <SwitchRow
            title={t("scan.options.handScanBins")}
            description={
              hasBinPreset ? t("scan.options.handScanBinsDescription") : t("scan.options.handScanBinsNoPreset")
            }
            value={handScanBins && hasBinPreset}
            disabled={!hasBinPreset}
            onValueChange={onHandScanBinsChange}
          />
        ) : null}
        <SwitchRow
          title={t("scan.options.removeMode")}
          description={t("scan.options.removeModeDescription")}
          value={removeMode}
          onValueChange={onRemoveModeChange}
        />
        <SwitchRow
          title={t("scan.options.allowDuplicates")}
          description={t("scan.options.allowDuplicatesDescription")}
          value={allowDuplicates}
          onValueChange={onAllowDuplicatesChange}
        />
      </View>
      <View style={{ gap: SPACING.sm }}>
        <SectionHeader title={t("scan.controls.sorter")} />
        {sorter.isConnected ? (
          <SwitchRow
            title={t("scan.options.autoFeed")}
            description={t("scan.options.autoFeedDescription")}
            value={autoFeed}
            onValueChange={onAutoFeedChange}
          />
        ) : null}
        <ListGroup>
          {showPreset && sortsCards ? (
            <ListRow
              icon="rules"
              title={t("scan.options.preset")}
              value={presetName ?? t("rules.choosePreset")}
              disabled={running}
              onPress={onChoosePreset}
            />
          ) : null}
          <ListRow
            icon="sorter"
            title={t("scan.controls.sorter")}
            subtitle={t("scan.controls.sorterDescription")}
            subtitleNumberOfLines={0}
            onPress={() => {
              onClose();
              router.push("/sorter");
            }}
          />
        </ListGroup>
      </View>
      <ListGroup>
        <ListRow icon="help" title={t("scan.tips.title")} onPress={onShowTips} />
      </ListGroup>
    </Sheet>
  );
}
