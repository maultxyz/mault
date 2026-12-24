import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
} from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { useMoveTargetCollections } from "@/features/collections/api/use-move-target-collections";
import { useMoveRuleScope } from "@/features/storage/api/use-move-rule-scope";
import { LocationMoveFields } from "@/features/storage/components/location-move-fields";
import { MoveByRulesForm } from "@/features/storage/components/move-by-rules-form";
import { useLocationMoveForm } from "@/features/storage/lib/use-location-move-form";
import {
  MOVE_USES_RULES_DESCRIPTION_ID,
  MOVE_USES_RULES_SWITCH_ID,
} from "@/lib/constants/storage";
import type { MoveToLocationDialogProps } from "@/lib/interfaces/storage";
import { collectionGuidFromMoveTarget } from "@magic-vault/shared";
import { IconBox, IconLoader2 } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function MoveToLocationDialog({
  open,
  count,
  scanIds,
  excludedLocationGuid,
  isMoving,
  showLocations = true,
  sourceCollectionGuid,
  onOpenChange,
  onMove,
  onMoveToCollection,
  onMovedByRules,
}: MoveToLocationDialogProps) {
  const { t } = useTranslation("storage");
  const [wantsRules, setWantsRules] = useState(false);
  const changeOpen = (nextOpen: boolean) => {
    if (!nextOpen) setWantsRules(false);
    onOpenChange(nextOpen);
  };
  const targetCollections = useMoveTargetCollections(
    onMoveToCollection ? sourceCollectionGuid : undefined,
  );
  const { form, locations, submit, isCreating } = useLocationMoveForm({
    open,
    excludedLocationGuid,
    showLocations,
    collections: targetCollections,
    onMove,
    onMoveToCollection,
    onMoved: () => changeOpen(false),
  });
  const ruleScope = useMoveRuleScope(scanIds ? sourceCollectionGuid : undefined);
  const isBusy = isMoving || isCreating || form.formState.isSubmitting;
  const hasCollections = targetCollections.length > 0;
  const hasRuleTargets =
    hasCollections || (showLocations && locations.length > 0);
  const offersRules = !!scanIds && !!ruleScope && hasRuleTargets;
  const usesRules = offersRules && wantsRules;
  const isCollectionTarget = !!collectionGuidFromMoveTarget(
    form.watch("locationGuid"),
  );

  return (
    <Dialog
      open={open}
      onOpenChange={changeOpen}
      drawerOnMobile={!offersRules}
      dismissible={!usesRules}
    >
      <DialogContent
        className={
          usesRules
            ? "flex max-h-[90dvh] flex-col sm:max-w-2xl"
            : undefined
        }
      >
        <DialogHeader>
          <DialogTitle>
            {hasCollections
              ? t("moveDialog.titleAnyTarget", { count })
              : t("moveDialog.title", { count })}
          </DialogTitle>
          <DialogDescription>
            {usesRules
              ? t("moveRules.description")
              : isCollectionTarget
                ? t("moveDialog.collectionDescription", { count })
                : t("moveDialog.description", { count })}
          </DialogDescription>
        </DialogHeader>
        {offersRules && (
          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel htmlFor={MOVE_USES_RULES_SWITCH_ID}>
                {t("moveRules.useRules")}
              </FieldLabel>
              <FieldDescription id={MOVE_USES_RULES_DESCRIPTION_ID}>
                {t("moveRules.useRulesDescription")}
              </FieldDescription>
            </FieldContent>
            <Switch
              id={MOVE_USES_RULES_SWITCH_ID}
              aria-describedby={MOVE_USES_RULES_DESCRIPTION_ID}
              checked={wantsRules}
              disabled={isBusy}
              onCheckedChange={setWantsRules}
            />
          </Field>
        )}
        {usesRules && open ? (
          <MoveByRulesForm
            scanIds={scanIds}
            scope={ruleScope}
            locations={locations}
            showLocations={showLocations}
            collections={targetCollections}
            sourceCollectionGuids={[sourceCollectionGuid ?? []].flat()}
            sourceLocationGuid={excludedLocationGuid}
            onMoved={onMovedByRules}
            onClose={() => changeOpen(false)}
          />
        ) : (
          <>
            <form
              id="move-to-location-form"
              onSubmit={submit}
              className="flex flex-col gap-4 md:gap-2"
            >
              <LocationMoveFields
                form={form}
                locations={locations}
                showLocations={showLocations}
                collections={targetCollections}
                idPrefix="move-to-location"
              />
            </form>
            <DialogFooter>
              <Button
                variant="outline"
                disabled={isBusy}
                onClick={() => changeOpen(false)}
              >
                {t("moveDialog.cancel")}
              </Button>
              <Button
                type="submit"
                form="move-to-location-form"
                disabled={isBusy}
              >
                {isBusy ? <IconLoader2 className="animate-spin" /> : <IconBox />}
                {t("moveDialog.confirm")}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
