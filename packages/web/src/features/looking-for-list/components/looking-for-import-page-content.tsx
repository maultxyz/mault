import { Callout } from "@/components/callout";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { PickImportColumns } from "@/features/business/components/pick-import/pick-import-columns";
import { PickImportSource } from "@/features/business/components/pick-import/pick-import-source";
import { PickImportSteps } from "@/features/business/components/pick-import/pick-import-steps";
import { useOrg } from "@/features/companies/api/use-organization";
import {
  importLookingForCards,
  lookingForImportPreviewQueryOptions,
  lookingForListKeys,
  lookingForOverviewQueryOptions,
} from "@/features/looking-for-list/api/looking-for-list";
import { useLookingForCatalogChoice } from "@/features/looking-for-list/api/use-looking-for-catalog-choice";
import { LookingForCatalogFields } from "@/features/looking-for-list/components/looking-for-catalog-fields";
import { LookingForImportReview } from "@/features/looking-for-list/components/looking-for-import-review";
import { useCsvImport } from "@/hooks/use-csv-import";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { PICK_IMPORT_STEPS } from "@/lib/constants/business";
import {
  LOOKING_FOR_IMPORT_DEFAULT_VALUES,
  LOOKING_FOR_IMPORT_FIELDS,
  LOOKING_FOR_PATH,
} from "@/lib/constants/looking-for-list";
import { MOBILE_NAV_SCROLL_PADDING_CLASS, MOBILE_PAGE_BODY_CLASS } from "@/lib/constants/nav";
import type { PickImportStep } from "@/lib/interfaces/business";
import type {
  LookingForImportFormValues,
  LookingForImportPreviewRequest,
} from "@/lib/interfaces/looking-for-list";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  COLLECTION_CSV_IMPORT_MAX_ROWS,
  collectionCsvFormatLabel,
  lookingForRowsWithMapping,
  parseLookingForImport,
  type LookingForCsvImportRequest,
} from "@magic-vault/shared";
import { IconArrowLeft, IconArrowRight, IconLoader2, IconPlus } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

export function LookingForImportPageContent() {
  const { t } = useTranslation("cards");
  const { t: tImport } = useTranslation("csvImport");
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { activeOrg } = useOrg();
  const orgId = activeOrg?.id;
  const { data: overview } = useQuery(lookingForOverviewQueryOptions(orgId));
  const catalog = useLookingForCatalogChoice();
  const form = useForm<LookingForImportFormValues>({
    defaultValues: LOOKING_FOR_IMPORT_DEFAULT_VALUES,
  });
  const text = useWatch({ control: form.control, name: "text" });
  const setText = (nextText: string) => form.setValue("text", nextText, { shouldDirty: true });
  const [step, setStep] = useState<PickImportStep>("source");
  const [previewRequest, setPreviewRequest] = useState<LookingForImportPreviewRequest | null>(null);
  const [isImported, setIsImported] = useState(false);
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const hasChangedStepRef = useRef(false);

  const list = useMemo(() => parseLookingForImport(text), [text]);
  const needsColumns = list.kind === "csv" && list.format === "generic";
  const csvImport = useCsvImport({
    type: "inventory",
    text: needsColumns ? list.csvText : "",
    enabled: needsColumns,
  });
  const { mapping, table } = csvImport;
  const rows = useMemo(
    () =>
      needsColumns
        ? mapping
          ? lookingForRowsWithMapping(table.rows, mapping, list.rows)
          : []
        : list.rows,
    [needsColumns, mapping, table.rows, list.rows],
  );

  const preview = useQuery(lookingForImportPreviewQueryOptions(orgId, previewRequest));
  const importCards = useMutation({
    mutationFn: ({ gameKey, lang, rows: importedRows }: LookingForCsvImportRequest) =>
      importLookingForCards({ gameKey, lang, rows: importedRows }),
    onSuccess: ({ newCardCount }) => {
      void queryClient.invalidateQueries({ queryKey: lookingForListKeys.root(orgId) });
      toast.success(t("lookingFor.import.added", { count: newCardCount }));
      setIsImported(true);
    },
  });

  useEffect(() => {
    if (hasChangedStepRef.current) stepHeadingRef.current?.focus();
  }, [step]);

  useEffect(() => {
    if (isImported) void navigate(LOOKING_FOR_PATH);
  }, [isImported, navigate]);

  const steps = PICK_IMPORT_STEPS.filter((candidate) => candidate !== "columns" || needsColumns);
  const stepIndex = steps.indexOf(step);
  const canEdit = overview?.canEdit ?? false;
  const newCardCount = preview.data?.newCardCount ?? 0;
  const canGoNext =
    step === "source"
      ? catalog.gameKey !== "" && (needsColumns ? mapping !== null : rows.length > 0)
      : csvImport.missingFields.length === 0 && rows.length > 0;

  const goTo = (next: PickImportStep) => {
    hasChangedStepRef.current = true;
    if (next === "review") {
      importCards.reset();
      setPreviewRequest({
        id: Date.now(),
        gameKey: catalog.gameKey,
        lang: catalog.language,
        rows,
      });
    }
    setStep(next);
  };

  const summary = !text.trim() ? null : list.kind === "empty" ? (
    <Callout variant="warning">{tImport("fallback.unrecognized")}</Callout>
  ) : (
    <div className="flex flex-col gap-1.5">
      <Callout variant="info">
        {list.kind === "list"
          ? tImport("fallback.decklist", { count: list.rows.length })
          : [
              collectionCsvFormatLabel(list.format) ?? tImport("pickImport.source.formats.generic"),
              tImport("pickImport.source.rowCount", {
                count: needsColumns ? table.rows.length : list.rows.length,
              }),
            ].join(" · ")}
      </Callout>
      {list.isOverRowLimit && (
        <Callout variant="warning">
          {t("lookingFor.import.overLimit", { max: COLLECTION_CSV_IMPORT_MAX_ROWS })}
        </Callout>
      )}
      {list.unrecognizedLanguages.length > 0 && (
        <Callout variant="warning">
          {t("lookingFor.import.unrecognizedLanguages", {
            values: list.unrecognizedLanguages.join(", "),
          })}
        </Callout>
      )}
    </div>
  );

  const title = t("lookingFor.import.title");
  const description = t("lookingFor.import.description");

  return (
    <div
      className={cn(
        "flex min-h-0 flex-1 flex-col overflow-y-auto",
        MOBILE_NAV_SCROLL_PADDING_CLASS,
      )}
    >
      {isMobile ? (
        <MobilePageHeader title={title} subtitle={description} backTo={LOOKING_FOR_PATH} />
      ) : (
        <PageHeader
          title={title}
          description={description}
          backTo={LOOKING_FOR_PATH}
          backLabel={t("lookingFor.import.back")}
        />
      )}
      <div
        className={
          isMobile
            ? MOBILE_PAGE_BODY_CLASS
            : "mx-auto flex w-full max-w-3xl flex-col gap-4 p-4 md:gap-3 md:px-3 md:py-3"
        }
      >
        {overview && !canEdit && (
          <Callout variant="warning">{t("lookingFor.manage.errors.forbidden")}</Callout>
        )}
        <PickImportSteps steps={steps} current={step} />
        <div className="flex flex-col gap-0.5">
          <h2
            ref={stepHeadingRef}
            tabIndex={-1}
            className="font-heading text-base font-semibold outline-none"
          >
            {tImport("pickImport.stepHeading", {
              current: stepIndex + 1,
              total: steps.length,
              title: t(`lookingFor.import.headings.${step}`),
            })}
          </h2>
          <p className="text-sm text-foreground/70">{t(`lookingFor.import.intros.${step}`)}</p>
        </div>

        {step === "source" && (
          <>
            <div className="flex flex-wrap gap-x-1.5 gap-y-2.5">
              <LookingForCatalogFields choice={catalog} disabled={false} />
            </div>
            <PickImportSource
              text={text}
              onTextChange={setText}
              onFileRead={(file) => setText(file.text)}
              placeholder={t("lookingFor.import.pastePlaceholder")}
              summary={summary}
            />
          </>
        )}
        {step === "columns" && (
          <PickImportColumns
            csvImport={csvImport}
            type="inventory"
            fields={LOOKING_FOR_IMPORT_FIELDS}
            fieldHintsKey="lookingForFieldHints"
          />
        )}
        {step === "review" && <LookingForImportReview preview={preview} />}
        {importCards.isError && (
          <div role="alert">
            <Callout variant="error">{t("lookingFor.manage.errors.saveFailed")}</Callout>
          </div>
        )}

        <div className="sticky bottom-0 z-10 -mx-4 mt-2 flex items-center justify-between gap-1.5 border-t bg-background/80 px-4 py-2.5 backdrop-blur-2xl md:-mx-3 md:px-3">
          {stepIndex > 0 ? (
            <Button
              variant="outline"
              disabled={importCards.isPending}
              onClick={() => goTo(steps[stepIndex - 1])}
            >
              <IconArrowLeft />
              {tImport("pickImport.actions.back")}
            </Button>
          ) : (
            <span />
          )}
          {step === "review" ? (
            <Button
              key="add"
              disabled={!canEdit || newCardCount === 0 || importCards.isPending || isImported}
              onClick={() => previewRequest && importCards.mutate(previewRequest)}
            >
              {importCards.isPending ? (
                <IconLoader2 className="animate-spin motion-reduce:animate-none" />
              ) : (
                <IconPlus />
              )}
              {t("lookingFor.import.add", { count: newCardCount })}
            </Button>
          ) : (
            <Button key="next" disabled={!canGoNext} onClick={() => goTo(steps[stepIndex + 1])}>
              {tImport("pickImport.actions.next")}
              <IconArrowRight />
            </Button>
          )}
        </div>
      </div>
      <UnsavedChangesGuard isDirty={text.trim() !== "" && !isImported} />
    </div>
  );
}
