import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  FlatList,
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { Icon } from "@/components/ui/icon";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { Screen } from "@/components/ui/screen";
import { useMachineLabels } from "@/features/machines/api/use-machine-labels";
import { MachinePageDots } from "@/features/machines/components/machine-page-dots";
import { MachinePanel } from "@/features/machines/components/machine-panel";
import { useMachinesPageEntries } from "@/features/raspberry-pis/api/use-raspberry-pi-hub";
import { LinkedPiMachinePanel } from "@/features/raspberry-pis/components/linked-pi-machine-panel";
import { useMobileSorterToolsEnabled } from "@/features/sorter/api/use-mobile-sorter-tools-enabled";
import { useTheme } from "@/hooks/use-theme";
import { IS_HOSTED_INSTANCE } from "@/lib/constants/config";
import { MACHINES_OVERVIEW_ROUTE, MACHINES_TABLET_MIN_WIDTH } from "@/lib/constants/machines";
import { RASPBERRY_PIS_SETTINGS_ROUTE } from "@/lib/constants/raspberry-pis";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import type { MachinesPageEntry } from "@magic-vault/shared";
import type { MachinesLayoutProps, MachinesPageEntryPanelProps } from "@/lib/interfaces/machines";

function MachinesPageEntryPanel({ entry, showsName, isVisible }: MachinesPageEntryPanelProps) {
  if (entry.host) {
    return <LinkedPiMachinePanel host={entry.host} machine={entry.machine} showsName={showsName} isVisible={isVisible} />;
  }
  return entry.machine ? <MachinePanel machine={entry.machine} showsName={showsName} isVisible={isVisible} /> : null;
}

function PhoneMachinesPager({ entries, requestedMachineId }: MachinesLayoutProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const { entryStatusLabel } = useMachineLabels();
  const { width } = useWindowDimensions();
  const pagerRef = useRef<FlatList<MachinesPageEntry>>(null);
  const [selectedMachineId, setSelectedMachineId] = useState<string | null>(requestedMachineId ?? null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const selectedIndex = Math.max(
    0,
    entries.findIndex((entry) => entry.id === selectedMachineId),
  );
  const selected = entries[selectedIndex];

  const showMachine = useCallback(
    (machineId: string) => {
      const index = entries.findIndex((entry) => entry.id === machineId);
      if (index < 0) return;
      setSelectedMachineId(machineId);
      pagerRef.current?.scrollToIndex({ index, animated: true });
    },
    [entries],
  );

  const syncSelectedPage = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / Math.max(width, 1));
    const entry = entries[index];
    if (entry) setSelectedMachineId(entry.id);
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: SCREEN_GUTTER, paddingBottom: SPACING.sm }}>
        {entries.length > 1 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("machines.machinePicker", { name: selected?.name ?? "" })}
            onPress={() => setPickerOpen(true)}
            style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm, alignSelf: "flex-start" }}
          >
            <AppText size="2xl" heading weight="semibold" numberOfLines={1} style={{ flexShrink: 1 }}>
              {selected?.name}
            </AppText>
            <Icon name="expand" size={20} color={colors.foreground} />
          </Pressable>
        ) : (
          <AppText size="2xl" heading weight="semibold" numberOfLines={1}>
            {selected?.name}
          </AppText>
        )}
      </View>
      <FlatList
        ref={pagerRef}
        data={entries}
        horizontal
        pagingEnabled
        initialScrollIndex={selectedIndex}
        showsHorizontalScrollIndicator={false}
        keyExtractor={(entry) => entry.id}
        getItemLayout={(_data, index) => ({ length: width, offset: width * index, index })}
        onMomentumScrollEnd={syncSelectedPage}
        renderItem={({ item, index }) => (
          <ScrollView
            style={{ width }}
            contentContainerStyle={{ paddingHorizontal: SCREEN_GUTTER, paddingBottom: SPACING.xxl * 2 }}
          >
            <MachinesPageEntryPanel entry={item} showsName={false} isVisible={index === selectedIndex} />
          </ScrollView>
        )}
      />
      <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom: SPACING.md }}>
        <MachinePageDots
          entries={entries}
          selectedMachineId={selected?.id ?? ""}
          onSelectMachine={showMachine}
        />
      </View>
      <OptionSheet
        visible={pickerOpen}
        title={t("machines.chooseMachine")}
        options={entries.map((entry) => ({
          value: entry.id,
          label: entry.name,
          description: entryStatusLabel(entry),
        }))}
        selected={selected ? [selected.id] : []}
        onSelect={(machineId) => {
          setPickerOpen(false);
          showMachine(machineId);
        }}
        onClose={() => setPickerOpen(false)}
      />
    </View>
  );
}

function TabletMachinesGrid({ entries }: MachinesLayoutProps) {
  const { width } = useWindowDimensions();
  const columnWidth = (width - SCREEN_GUTTER * 2 - SPACING.xl) / 2;

  return (
    <ScrollView
      contentContainerStyle={{
        flexDirection: "row",
        flexWrap: "wrap",
        gap: SPACING.xl,
        padding: SCREEN_GUTTER,
        paddingBottom: SPACING.xxl,
      }}
    >
      {entries.map((entry) => (
        <View key={entry.id} style={{ width: entries.length === 1 ? "100%" : columnWidth }}>
          <MachinesPageEntryPanel entry={entry} showsName isVisible />
        </View>
      ))}
    </ScrollView>
  );
}

export default function MachinesScreen() {
  const { t } = useTranslation();
  const { machine: requestedMachineId } = useLocalSearchParams<{ machine?: string }>();
  const entries = useMachinesPageEntries();
  const { width } = useWindowDimensions();
  const isTablet = width >= MACHINES_TABLET_MIN_WIDTH;
  const showsRaspberryPis = IS_HOSTED_INSTANCE;
  const hasSorterTools = useMobileSorterToolsEnabled();

  return (
    <Screen
      scroll={false}
      padded={false}
      header={
        <PageHeader
          title={t("machines.title")}
          onBack={() => router.back()}
          actions={
            <>
              {hasSorterTools ? (
                <IconButton
                  icon="rules"
                  accessibilityLabel={t("machines.overview.title")}
                  onPress={() => router.push(MACHINES_OVERVIEW_ROUTE)}
                />
              ) : null}
              {entries.length > 0 && showsRaspberryPis ? (
                <IconButton
                  icon="sorter"
                  accessibilityLabel={t("machines.raspberryPis")}
                  onPress={() => router.push(RASPBERRY_PIS_SETTINGS_ROUTE)}
                />
              ) : null}
            </>
          }
        />
      }
    >
      {entries.length === 0 ? (
        <View style={{ padding: SCREEN_GUTTER }}>
          <EmptyState
            icon="monitor"
            title={t("machines.empty.title")}
            description={t("machines.empty.description")}
            action={
              showsRaspberryPis ? (
                <Button
                  variant="secondary"
                  icon="sorter"
                  label={t("machines.raspberryPis")}
                  onPress={() => router.push(RASPBERRY_PIS_SETTINGS_ROUTE)}
                />
              ) : undefined
            }
          />
        </View>
      ) : isTablet ? (
        <TabletMachinesGrid entries={entries} />
      ) : (
        <PhoneMachinesPager entries={entries} requestedMachineId={requestedMachineId} />
      )}
    </Screen>
  );
}
