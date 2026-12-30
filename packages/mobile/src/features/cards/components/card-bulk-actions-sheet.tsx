import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BULK_MOVE_RULES_FLAG, EXPORT_RULES_FLAG, READY_TO_LIST_CARD_TAG, cardTagsFor, type CardTag } from "@magic-vault/shared";
import { useConditionGrades } from "@/hooks/use-condition-grades";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { OptionSheet } from "@/components/ui/option-sheet";
import { Sheet } from "@/components/ui/sheet";
import { useMobilePricing } from "@/features/business/api/use-mobile-pricing";
import { rememberSetPricesSelection } from "@/features/business/lib/set-prices-selection-store";
import { useCardBulkActions } from "@/features/cards/api/use-card-bulk-actions";
import { useScanPhotoZip } from "@/features/cards/api/use-scan-photo-zip";
import { ScanPhotoZipRow } from "@/features/cards/components/scan-photo-zip-row";
import { setExportRulesSelection } from "@/features/cards/lib/export-rules-selection-store";
import { setBulkMoveSelection } from "@/features/cards/lib/bulk-move-selection-store";
import { ExportFormatGroups } from "@/features/cards/components/export-format-groups";
import { ExportedCardsSheet } from "@/features/cards/components/exported-cards-sheet";
import { useMobileScanToolsEnabled } from "@/features/scanner/api/use-mobile-scan-tools-enabled";
import { useManapoolActions } from "@/features/integrations/api/use-manapool-actions";
import { billingQueryOptions } from "@/features/org/api/billing";
import { storageLocationsQueryOptions } from "@/features/storage/api/storage";
import { useActiveOrgId } from "@/hooks/use-org";
import { SET_PRICES_ROUTE } from "@/lib/constants/business";
import { BULK_EXPORT_ROUTE, BULK_MOVE_ROUTE } from "@/lib/constants/cards";
import { SPACING } from "@/lib/constants/theme";
import type { CardBulkActionsPicker, CardBulkActionsSheetProps } from "@/lib/interfaces/cards";
import { privateTitleIcon } from "@/lib/private-title-icon";

export function CardBulkActionsSheet({
  visible,
  references,
  storageLocationGuid,
  exportName,
  onClose,
  onFinished,
  unmatchedActions,
  isExportFollowUp = false,
}: CardBulkActionsSheetProps) {
  const { t } = useTranslation();
  const conditionGrades = useConditionGrades();
  const [picker, setPicker] = useState<CardBulkActionsPicker | null>(null);
  const orgId = useActiveOrgId();
  const billing = useQuery(billingQueryOptions(orgId));
  const canUseStorage = !!billing.data && billing.data.storage !== false;
  const locations = useQuery(storageLocationsQueryOptions(orgId, canUseStorage && (visible || picker !== null)));
  const moveTargets = (locations.data ?? []).filter((location) => location.guid !== storageLocationGuid);
  const hasScanTools = useMobileScanToolsEnabled();
  const bulk = useCardBulkActions({
    references,
    storageLocationGuid,
    exportName,
    onFinished,
    onExported: hasScanTools ? () => setPicker("exported") : undefined,
  });
  const count = references.length;
  const canMoveByRules =
    billing.data?.featureFlags?.[BULK_MOVE_RULES_FLAG] === true &&
    bulk.ruleGameGuid !== null &&
    ((canUseStorage && moveTargets.length > 0) || bulk.targetCollections.length > 0);
  const photoZip = useScanPhotoZip({ exportName, onStarted: onFinished });
  const canExportByRules =
    billing.data?.featureFlags?.[EXPORT_RULES_FLAG] === true && bulk.ruleGameGuid !== null;
  const unmatchedCount = unmatchedActions?.count ?? 0;
  const manapool = useManapoolActions();
  const canSetPrices = useMobilePricing().setPricesTabs.length > 0;
  const tagOptions = cardTagsFor(
    billing.data?.businessTools === true && billing.data.featureFlags?.marketplaceListings === true,
    billing.data?.featureFlags,
  ).map((tag) => ({
    value: tag,
    label: t(`cardTags.names.${tag}`),
  }));

  const choose = (action: () => void) => {
    setPicker(null);
    onClose();
    action();
  };

  return (
    <>
      <Sheet
        visible={visible && !isExportFollowUp && picker == null}
        onClose={onClose}
        title={t("cardBulk.selectedCount", { count: count + unmatchedCount })}
      >
        {unmatchedActions && unmatchedCount > 0 ? (
          <ListGroup>
            <ListRow
              icon="refresh"
              title={t("cardBulk.retryUnmatched", { count: unmatchedCount })}
              disabled={unmatchedActions.isBusy}
              onPress={() => choose(unmatchedActions.onRetry)}
            />
            <ListRow
              icon="trash"
              tone="destructive"
              title={t("cardBulk.removeUnmatched", { count: unmatchedCount })}
              disabled={unmatchedActions.isBusy}
              onPress={() => choose(unmatchedActions.onRemove)}
            />
          </ListGroup>
        ) : null}
        {count > 0 ? (
          <ListGroup>
            {bulk.exportAdapters.length > 0 || photoZip.isOffered ? (
              <ListRow icon="upload" title={t("export.button")} disabled={bulk.isPending} onPress={() => setPicker("export")} />
            ) : null}
            {bulk.foilOptions ? (
              <ListRow icon="sparkles" title={t("cardDetail.foil")} disabled={bulk.isPending} onPress={() => setPicker("foil")} />
            ) : null}
            <ListRow
              icon="condition"
              title={t("cardDetail.condition")}
              disabled={bulk.isPending}
              onPress={() => setPicker("condition")}
            />
            {canSetPrices ? (
              <ListRow
                icon="tag"
                title={t("business.setPrices.button")}
                disabled={bulk.isPending}
                onPress={() =>
                  choose(() => {
                    rememberSetPricesSelection({
                      scanIds: references.map((reference) => reference.scanId),
                      onFinished,
                    });
                    router.push(SET_PRICES_ROUTE);
                  })
                }
              />
            ) : null}
            {tagOptions.some(({ value }) => value === READY_TO_LIST_CARD_TAG) ? (
              <ListRow
                icon="store"
                title={t(`cardTags.names.${READY_TO_LIST_CARD_TAG}`)}
                disabled={bulk.isPending}
                onPress={() => choose(() => bulk.setTag(READY_TO_LIST_CARD_TAG, true))}
              />
            ) : null}
            {manapool.canUpload ? (
              <ListRow
                icon="upload"
                title={t("settings.manapool.upload")}
                disabled={manapool.upload.isPending}
                onPress={() => choose(() => manapool.upload.mutate(references.map((reference) => reference.scanId)))}
              />
            ) : null}
            {manapool.canUpload ? (
              <ListRow
                icon="close"
                title={t("settings.manapool.remove")}
                disabled={manapool.remove.isPending}
                onPress={() => choose(() => manapool.remove.mutate(references.map((reference) => reference.scanId)))}
              />
            ) : null}
            <ListRow icon="bookmark" title={t("cardBulk.addTag")} disabled={bulk.isPending} onPress={() => setPicker("addTag")} />
            <ListRow
              icon="bookmark"
              title={t("cardBulk.removeTag")}
              disabled={bulk.isPending}
              onPress={() => setPicker("removeTag")}
            />
            {canUseStorage && moveTargets.length > 0 ? (
              <ListRow
                icon="transfer"
                title={t("storage.moveToLocation")}
                disabled={bulk.isPending}
                onPress={() => setPicker("location")}
              />
            ) : null}
            {bulk.targetCollections.length > 0 ? (
              <ListRow
                icon="collections"
                title={t("storage.moveToCollection")}
                disabled={bulk.isPending}
                onPress={() => setPicker("collection")}
              />
            ) : null}
            {canMoveByRules ? (
              <ListRow
                icon="rules"
                title={t("moveRules.title")}
                disabled={bulk.isPending}
                onPress={() =>
                  choose(() => {
                    setBulkMoveSelection({ references, storageLocationGuid, onFinished });
                    router.push(BULK_MOVE_ROUTE);
                  })
                }
              />
            ) : null}
            {storageLocationGuid ? (
              <ListRow
                icon="storage"
                title={t("cardBulk.removeFromLocation")}
                disabled={bulk.isPending}
                onPress={() => {
                  onClose();
                  bulk.confirmRemoveFromLocation();
                }}
              />
            ) : null}
            <ListRow
              icon="trash"
              tone="destructive"
              title={t("cardBulk.delete")}
              disabled={bulk.isPending}
              onPress={() => {
                onClose();
                bulk.confirmDelete();
              }}
            />
          </ListGroup>
        ) : null}
      </Sheet>
      <ExportedCardsSheet
        visible={picker === "exported" || (visible && isExportFollowUp && picker == null)}
        count={count}
        onMove={canUseStorage && moveTargets.length > 0 ? () => setPicker("location") : undefined}
        onDelete={() => choose(bulk.confirmDelete)}
        onKeep={() => choose(onFinished)}
      />
      <Sheet
        visible={picker === "export"}
        onClose={() => setPicker(null)}
        title={t("export.button")}
        contentContainerStyle={{ gap: SPACING.md }}
      >
        <ExportFormatGroups
          key={picker === "export" ? "open" : "closed"}
          adapters={bulk.exportAdapters}
          cardCount={count}
          onExport={(run) => choose(() => bulk.exportCsv(run))}
        />
        {photoZip.isOffered || canExportByRules ? (
          <ListGroup>
            {photoZip.isOffered ? (
              <ScanPhotoZipRow
                isPlanLocked={photoZip.isPlanLocked}
                disabled={photoZip.isStarting}
                onPress={() => choose(() => photoZip.startZip(references.map((reference) => reference.scanId)))}
              />
            ) : null}
            {canExportByRules ? (
              <ListRow
                icon="rules"
                title={t("export.byRules")}
                onPress={() =>
                  choose(() => {
                    setExportRulesSelection({ references, storageLocationGuid, exportName, onFinished });
                    router.push(BULK_EXPORT_ROUTE);
                  })
                }
              />
            ) : null}
          </ListGroup>
        ) : null}
      </Sheet>
      <OptionSheet
        visible={picker === "foil"}
        title={t("cardDetail.foil")}
        options={[
          { value: "", label: t("cardDetail.foilNone") },
          ...(bulk.foilOptions ?? []).map((type) => ({ value: type, label: type })),
        ]}
        selected={[]}
        onSelect={(value) => choose(() => bulk.setFoilType(value === "" ? null : value))}
        onClose={() => setPicker(null)}
      />
      <OptionSheet
        visible={picker === "condition"}
        title={t("cardDetail.condition")}
        options={conditionGrades.choices.map((choice) => ({ value: choice.value, label: choice.label }))}
        selected={[]}
        onSelect={(value) => {
          const fields = conditionGrades.fieldsOfGrade(value);
          if (fields) choose(() => bulk.setCondition(fields));
        }}
        onClose={() => setPicker(null)}
      />
      <OptionSheet
        visible={picker === "addTag" || picker === "removeTag"}
        title={picker === "removeTag" ? t("cardBulk.removeTag") : t("cardBulk.addTag")}
        options={tagOptions}
        selected={[]}
        onSelect={(value) => {
          const enabled = picker === "addTag";
          choose(() => bulk.setTag(value as CardTag, enabled));
        }}
        onClose={() => setPicker(null)}
      />
      <OptionSheet
        visible={picker === "location"}
        title={t("storage.moveToLocation")}
        options={moveTargets.map((location) => ({ value: location.guid, label: location.name, titleIcon: privateTitleIcon(location, t) }))}
        selected={[]}
        searchPlaceholder={t("storage.searchLocations")}
        onSelect={(locationGuid) =>
          choose(() =>
            bulk.moveToLocation(locationGuid, moveTargets.find((location) => location.guid === locationGuid)?.name ?? ""),
          )
        }
        onClose={() => setPicker(null)}
      />
      <OptionSheet
        visible={picker === "collection"}
        title={t("storage.moveToCollection")}
        options={bulk.targetCollections.map((collection) => ({ value: collection.guid, label: collection.name, titleIcon: privateTitleIcon(collection, t) }))}
        selected={[]}
        searchPlaceholder={t("storage.searchCollections")}
        onSelect={(collectionGuid) =>
          choose(() =>
            bulk.moveToCollection(
              collectionGuid,
              bulk.targetCollections.find((collection) => collection.guid === collectionGuid)?.name ?? "",
            ),
          )
        }
        onClose={() => setPicker(null)}
      />
    </>
  );
}
