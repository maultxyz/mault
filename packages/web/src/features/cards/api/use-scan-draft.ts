import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";
import type { ScanDraftOptions } from "@/lib/interfaces/cards";
import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import {
  type CardConditionFields,
  scanDraftFormSchema,
  type ScanDraftFormValues,
} from "@magic-vault/shared";

export function useScanDraft({
  scanId,
  savedFoilType,
  savedStamp,
  savedCondition,
  savedCardmarketCondition,
  savedLanguage,
  savedAcquisitionCost,
  setCardFoilType,
  setCardStamp,
  setCardCondition,
  setCardLanguage,
  setCardAcquisitionCost,
}: ScanDraftOptions) {
  const values = useMemo<ScanDraftFormValues>(
    () => ({
      foilType: savedFoilType,
      stamp: savedStamp,
      condition: savedCondition,
      cardmarketCondition: savedCardmarketCondition,
      language: savedLanguage,
      acquisitionCost: savedAcquisitionCost,
    }),
    [savedFoilType, savedStamp, savedCondition, savedCardmarketCondition, savedLanguage, savedAcquisitionCost],
  );
  const form = useForm<ScanDraftFormValues>({
    resolver: zodResolver(scanDraftFormSchema),
    values,
    resetOptions: { keepDirtyValues: true },
  });
  const { isDirty, dirtyFields } = form.formState;
  const [afterCommit, setAfterCommit] = useState<(() => void) | null>(null);
  const draftScanIdRef = useRef(scanId);

  useEffect(() => {
    if (draftScanIdRef.current === scanId) return;
    draftScanIdRef.current = scanId;
    form.reset(values, DISCARD_RESET_OPTIONS);
  }, [form, scanId, values]);

  const commit = useCallback(
    () =>
      form.handleSubmit((draft) => {
        if (!scanId) return;
        if (dirtyFields.foilType) {
          setCardFoilType(scanId, draft.foilType);
        }
        if (dirtyFields.stamp) {
          setCardStamp(scanId, draft.stamp);
        }
        if (dirtyFields.condition || dirtyFields.cardmarketCondition) {
          setCardCondition(scanId, draft.condition, draft.cardmarketCondition);
        }
        if (dirtyFields.language) {
          setCardLanguage(scanId, draft.language);
        }
        if (dirtyFields.acquisitionCost) {
          setCardAcquisitionCost(scanId, draft.acquisitionCost);
        }
        if (draftScanIdRef.current === scanId) form.reset(draft);
      })(),
    [
      form,
      scanId,
      dirtyFields,
      setCardFoilType,
      setCardStamp,
      setCardCondition,
      setCardLanguage,
      setCardAcquisitionCost,
    ],
  );

  const runAfterCommit = useCallback(
    (action: () => void) => {
      if (!form.formState.isDirty) {
        action();
        return;
      }
      void commit().then(() => {
        if (draftScanIdRef.current === scanId) setAfterCommit(() => action);
      });
    },
    [form, commit, scanId],
  );

  useEffect(() => {
    if (!afterCommit || isDirty) return;
    setAfterCommit(null);
    afterCommit();
  }, [afterCommit, isDirty]);

  return {
    foilType: form.watch("foilType"),
    stamp: form.watch("stamp"),
    condition: form.watch("condition"),
    cardmarketCondition: form.watch("cardmarketCondition"),
    language: form.watch("language"),
    acquisitionCost: form.watch("acquisitionCost"),
    acquisitionCostError: form.formState.errors.acquisitionCost?.message,
    isDirty,
    isSaving: form.formState.isSubmitting,
    setFoilType: (foilType: string | null) =>
      form.setValue("foilType", foilType, { shouldDirty: true }),
    setStamp: (stamp: string | null) =>
      form.setValue("stamp", stamp, { shouldDirty: true }),
    setCondition: (condition: ScanDraftFormValues["condition"]) => {
      form.setValue("condition", condition, { shouldDirty: true });
      form.setValue("cardmarketCondition", null, { shouldDirty: true });
    },
    setConditionFields: (fields: CardConditionFields) => {
      form.setValue("condition", fields.condition, { shouldDirty: true });
      form.setValue("cardmarketCondition", fields.cardmarketCondition, { shouldDirty: true });
    },
    setLanguage: (language: string) =>
      form.setValue("language", language, { shouldDirty: true }),
    setAcquisitionCost: (cost: number) =>
      form.setValue("acquisitionCost", Number.isNaN(cost) ? null : cost, {
        shouldDirty: true,
      }),
    save: () => void commit(),
    discard: () => form.reset(values, DISCARD_RESET_OPTIONS),
    runAfterCommit,
  };
}
