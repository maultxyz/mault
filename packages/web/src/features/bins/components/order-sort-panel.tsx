import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { useOrderSortPass } from "@/features/bins/api/use-order-sort-pass";
import { OrderSortStepActions } from "@/features/bins/components/order-sort-step-actions";
import { OrderSortStepDialog } from "@/features/bins/components/order-sort-step-dialog";
import { ORDER_SORT_FILE_ACCEPT, ORDER_SORT_HEADING_ID } from "@/lib/constants/bins";
import { orderSortPathLabel } from "@magic-vault/shared";
import { IconFileUpload } from "@tabler/icons-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

export function OrderSortPanel() {
  const { t, i18n } = useTranslation("bins");
  const { isPresetMutating } = useBinConfigs();
  const {
    isActive,
    list,
    sections,
    conditions,
    pass,
    nextSiblingPath,
    setConditions,
    importFile,
  } = useOrderSortPass();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingPath, setPendingPath] = useState<number[] | null>(null);

  if (!isActive) return null;

  const toggleCondition = (condition: string, checked: boolean) =>
    void setConditions(
      checked
        ? [...conditions, condition]
        : conditions.filter((selected) => selected !== condition),
    );

  return (
    <section
      aria-labelledby={ORDER_SORT_HEADING_ID}
      className="flex flex-col gap-4 rounded-card border bg-card p-3 md:gap-2 md:p-2.5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id={ORDER_SORT_HEADING_ID} className="font-heading text-sm font-semibold">
            {t("orderSortPanel.heading")}
          </h2>
          <p className="text-sm text-foreground/70">
            {list
              ? t("orderSortPanel.imported", {
                  fileName: list.fileName || t("orderSortPanel.untitledFile"),
                  date: new Date(list.importedAt).toLocaleDateString(i18n.language),
                  count: list.lines.length,
                })
              : t("orderSortPanel.noList")}
          </p>
        </div>
        <Button
          type="button"
          variant={list ? "outline" : "default"}
          disabled={isPresetMutating}
          onClick={() => fileInputRef.current?.click()}
        >
          <IconFileUpload />
          {list ? t("orderSortPanel.replaceFile") : t("orderSortPanel.importFile")}
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept={ORDER_SORT_FILE_ACCEPT}
          className="hidden"
          tabIndex={-1}
          aria-hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void importFile(file);
          }}
        />
      </div>

      {list && sections.length === 0 && (
        <Callout>{t("orderSortPanel.noSectionsForGame")}</Callout>
      )}

      {sections.length > 0 && (
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-xs font-medium">
            {t("orderSortPanel.sectionsLabel")}
          </legend>
          {sections.map((section) => (
            <Label
              key={section.condition}
              className="flex items-center gap-2 font-normal"
            >
              <Checkbox
                checked={conditions.includes(section.condition)}
                disabled={isPresetMutating}
                onCheckedChange={(checked) =>
                  toggleCondition(section.condition, checked === true)
                }
              />
              <span className="min-w-0 flex-1">
                {section.condition || t("orderSortPanel.noCondition")}
              </span>
              <span className="text-xs text-foreground/70 tabular-nums">
                {t("orderSortPanel.cardCount", { count: section.cardCount })}
              </span>
            </Label>
          ))}
          <p className="text-xs text-foreground/70">
            {t("orderSortPanel.sectionsDescription")}
          </p>
        </fieldset>
      )}

      {list && conditions.length > 0 && !pass && (
        <Callout>{t("orderSortPanel.needBins")}</Callout>
      )}

      {pass && (
        <>
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium">
              {t("orderSortPanel.passRange", {
                first: pass.firstPosition,
                last: pass.lastPosition,
                count: pass.cardCount,
              })}
            </p>
            {pass.path.length > 0 && (
              <p className="text-xs text-foreground/70">
                {t("orderSortPanel.pileLabel", { pile: orderSortPathLabel(pass.path) })}
              </p>
            )}
          </div>
          <Callout>
            {pass.path.length > 0
              ? t("orderSortPanel.pileHint", {
                  first: pass.firstPosition,
                  last: pass.lastPosition,
                })
              : t("orderSortPanel.sectionHint")}
          </Callout>
          <OrderSortStepActions
            pass={pass}
            nextSiblingPath={nextSiblingPath}
            disabled={isPresetMutating}
            onChoose={setPendingPath}
          />
        </>
      )}

      <OrderSortStepDialog
        pendingPath={pendingPath}
        onClose={() => setPendingPath(null)}
      />
    </section>
  );
}
