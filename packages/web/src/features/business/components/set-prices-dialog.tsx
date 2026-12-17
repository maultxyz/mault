import { ResponsiveSegmented } from "@/components/responsive-segmented";
import { ViewTabs } from "@/components/view-tabs";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { setCardCost, setCardSellPrice } from "@/features/business/api/business";
import { useBusinessAction } from "@/features/business/api/use-business";
import { NumberInput } from "@/features/business/components/number-input";
import { RepricePreview } from "@/features/business/components/reprice-preview";
import { usePriceSource } from "@/hooks/use-price-source";
import {
  CARD_COST_FORM_DEFAULT_VALUES,
  SELL_PRICE_FORM_DEFAULT_VALUES,
  SET_PRICES_TABS,
} from "@/lib/constants/business";
import type {
  SetPricesDialogProps,
  SetPricesFormsProps,
  SetPricesTab,
  SetPricesTabFormProps,
} from "@/lib/interfaces/business";
import { toast } from "@/lib/toast";
import {
  CARD_COST_MODES,
  cardCostFormSchema,
  SELL_PRICE_FORM_MODES,
  sellPriceFormSchema,
  type CardCostFormValues,
  type CardSellPriceRequest,
  type CardSellRule,
  type SellPriceFormValues,
} from "@magic-vault/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useId, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";

function sellFormValuesOf(rule: CardSellRule | undefined): SellPriceFormValues {
  return rule?.fixedPrice != null
    ? { mode: "fixed", fixedPrice: rule.fixedPrice }
    : SELL_PRICE_FORM_DEFAULT_VALUES;
}

function sellPriceRequestOf(scanIds: string[], values: SellPriceFormValues): CardSellPriceRequest {
  return values.mode === "fixed"
    ? { scanIds, mode: "fixed", fixedPrice: values.fixedPrice }
    : { scanIds, mode: "default" };
}

function SellPriceForm({ scanIds, sellRule, onDone }: SetPricesTabFormProps) {
  const { t } = useTranslation("business");
  const run = useBusinessAction();
  const { format } = usePriceSource();
  const formId = useId();
  const fixedId = useId();
  const form = useForm<SellPriceFormValues>({
    resolver: zodResolver(sellPriceFormSchema),
    defaultValues: sellFormValuesOf(sellRule),
  });
  const sellMode = useWatch({ control: form.control, name: "mode" });
  const fixedPrice = useWatch({ control: form.control, name: "fixedPrice" });

  const submit = async (values: SellPriceFormValues) => {
    const result = await run(() => setCardSellPrice(sellPriceRequestOf(scanIds, values)), undefined, {
      refreshes: ["pricing", "cards"],
    });
    if (!result) return;
    toast.success(t("setPrices.sell.applied", { count: result.data?.updated ?? scanIds.length }));
    onDone();
  };

  return (
    <>
      <form
        id={formId}
        className="flex flex-col gap-4 md:gap-2"
        onSubmit={form.handleSubmit(submit)}
      >
        <Controller
          control={form.control}
          name="mode"
          render={({ field }) => (
            <ResponsiveSegmented
              label={t("setPrices.sell.modeLabel")}
              items={SELL_PRICE_FORM_MODES.map((option) => ({
                key: option,
                label: t(`setPrices.sell.modes.${option}`),
              }))}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
        {sellMode === "fixed" ? (
          <>
            <Controller
              control={form.control}
              name="fixedPrice"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid || undefined}>
                  <FieldLabel htmlFor={fixedId}>{t("setPrices.sell.fixedLabel")}</FieldLabel>
                  <NumberInput
                    id={fixedId}
                    min={0}
                    step={0.01}
                    className="w-32 tabular-nums"
                    aria-invalid={fieldState.invalid}
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={field.value}
                    onChange={field.onChange}
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
            <p className="text-xs text-foreground/70">
              {t("setPrices.sell.fixedExample", {
                price: format(Number.isFinite(fixedPrice) ? fixedPrice : 0),
              })}
            </p>
          </>
        ) : (
          <p className="text-xs text-foreground/70">{t("setPrices.sell.rulesHint")}</p>
        )}
      </form>
      <DialogFooter>
        <Button variant="outline" onClick={onDone}>
          {t("actions.back")}
        </Button>
        <Button type="submit" form={formId} disabled={form.formState.isSubmitting}>
          {t("setPrices.sell.apply", { count: scanIds.length })}
        </Button>
      </DialogFooter>
    </>
  );
}

function CardCostForm({ scanIds, onDone }: SetPricesTabFormProps) {
  const { t } = useTranslation("business");
  const run = useBusinessAction();
  const formId = useId();
  const amountId = useId();
  const form = useForm<CardCostFormValues>({
    resolver: zodResolver(cardCostFormSchema),
    defaultValues: CARD_COST_FORM_DEFAULT_VALUES,
  });
  const costMode = useWatch({ control: form.control, name: "mode" });

  const submit = async (values: CardCostFormValues) => {
    const result = await run(() => setCardCost({ scanIds, ...values }), undefined, {
      refreshes: ["pricing", "intake", "cards"],
    });
    if (!result) return;
    toast.success(t("setPrices.cost.applied", { count: result.data?.updated ?? 0 }));
    onDone();
  };

  return (
    <>
      <form
        id={formId}
        className="flex flex-col gap-4 md:gap-2"
        onSubmit={form.handleSubmit(submit)}
      >
        <Controller
          control={form.control}
          name="mode"
          render={({ field }) => (
            <ResponsiveSegmented
              label={t("setPrices.cost.modeLabel")}
              items={CARD_COST_MODES.map((option) => ({
                key: option,
                label: t(`setPrices.cost.modes.${option}`),
              }))}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
        <p className="text-xs text-foreground/70">{t(`setPrices.cost.modeHints.${costMode}`)}</p>
        <Controller
          control={form.control}
          name="amount"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <FieldLabel htmlFor={amountId}>
                {t(`setPrices.cost.amountLabels.${costMode}`)}
              </FieldLabel>
              <NumberInput
                id={amountId}
                min={0}
                step={0.01}
                className="w-32 tabular-nums"
                aria-invalid={fieldState.invalid}
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value}
                onChange={field.onChange}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <p className="text-xs text-foreground/70">{t("setPrices.cost.intakeNote")}</p>
      </form>
      <DialogFooter>
        <Button variant="outline" onClick={onDone}>
          {t("actions.back")}
        </Button>
        <Button type="submit" form={formId} disabled={form.formState.isSubmitting}>
          {t("setPrices.cost.apply", { count: scanIds.length })}
        </Button>
      </DialogFooter>
    </>
  );
}

function SetPricesForms({
  scanIds,
  tabs,
  initialTab,
  sellRule,
  onDone,
}: SetPricesFormsProps) {
  const { t } = useTranslation("business");
  const [tab, setTab] = useState<SetPricesTab>(
    initialTab && tabs.includes(initialTab) ? initialTab : tabs[0],
  );

  return (
    <>
      {tabs.length > 1 && (
        <ViewTabs
          label={t("setPrices.tabsLabel")}
          fill
          items={SET_PRICES_TABS.filter((key) => tabs.includes(key)).map((key) => ({
            key,
            label: t(`setPrices.tabs.${key}`),
          }))}
          value={tab}
          onChange={setTab}
        />
      )}
      {tab === "sell" && (
        <SellPriceForm key="sell" scanIds={scanIds} sellRule={sellRule} onDone={onDone} />
      )}
      {tab === "cost" && <CardCostForm key="cost" scanIds={scanIds} onDone={onDone} />}
      {tab === "reprice" && <RepricePreview key="reprice" scope={{ scanIds }} onDone={onDone} />}
    </>
  );
}

export function SetPricesDialog({
  scanIds,
  open,
  onOpenChange,
  tabs,
  initialTab,
  sellRule,
}: SetPricesDialogProps) {
  const { t } = useTranslation("business");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={tabs.includes("reprice") ? "sm:max-w-2xl" : "sm:max-w-md"}>
        <DialogHeader>
          <DialogTitle>{t("setPrices.title", { count: scanIds.length })}</DialogTitle>
          <DialogDescription>{t("setPrices.description")}</DialogDescription>
        </DialogHeader>
        {open && tabs.length > 0 && (
          <SetPricesForms
            scanIds={scanIds}
            tabs={tabs}
            initialTab={initialTab}
            sellRule={sellRule}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
