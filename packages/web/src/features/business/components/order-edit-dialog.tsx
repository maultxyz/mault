import { Button } from "@/components/ui/button";
import { FoilFinishBadge } from "@/features/cards/components/foil-finish-badge";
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
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { updateOrder } from "@/features/business/api/business";
import { SalesChannelSelect } from "@/features/business/components/sales-channel-select";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useBusinessAction } from "@/features/business/api/use-business";
import type { OrderEditDialogProps } from "@/lib/interfaces/business";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  addOrderLines,
  isSalesChannel,
  ORDER_LINE_QUANTITY_MAX,
  TRADE_SALES_CHANNEL,
  orderLineLabel,
  parseOrderImport,
  toOrderLineInput,
  orderEditSchema,
  type OrderEditFormValues,
} from "@magic-vault/shared";
import { IconLoader2, IconPlus, IconTrash } from "@tabler/icons-react";
import { useConditionScale } from "@/hooks/use-condition-scale";
import { useOnOpen } from "@/hooks/use-on-open";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function OrderEditDialog({
  order,
  open,
  onOpenChange,
}: OrderEditDialogProps) {
  const { t } = useTranslation("business");
  const run = useBusinessAction();
  const conditionScale = useConditionScale();
  const editsSalesChannel = useFeatureFlag("salesChannels") && order.salesChannel !== TRADE_SALES_CHANNEL;
  const form = useForm<OrderEditFormValues>({
    resolver: zodResolver(orderEditSchema),
    defaultValues: { name: "", salesChannel: null, lines: [], cardsToAdd: "" },
  });
  const { fields, replace, remove } = useFieldArray({
    control: form.control,
    name: "lines",
  });
  const lines = useWatch({ control: form.control, name: "lines" });
  const cardsToAdd = useWatch({ control: form.control, name: "cardsToAdd" });
  const linesToAdd = parseOrderImport(cardsToAdd ?? "", conditionScale).lines;

  useOnOpen(open, () =>
    form.reset({
      name: order.name,
      salesChannel: isSalesChannel(order.salesChannel) ? order.salesChannel : null,
      lines: order.lines.map(toOrderLineInput),
      cardsToAdd: "",
    }),
  );

  const addCards = () => {
    if (linesToAdd.length === 0) return;
    replace(addOrderLines(lines, linesToAdd));
    form.setValue("cardsToAdd", "");
  };

  const submit = async (values: OrderEditFormValues) => {
    const result = await run(
      () =>
        updateOrder(order.guid, {
          name: values.name,
          ...(editsSalesChannel ? { salesChannel: values.salesChannel ?? null } : {}),
          lines: addOrderLines(
            values.lines,
            parseOrderImport(values.cardsToAdd, conditionScale).lines,
          ),
        }),
      t("orders.edited"),
    );
    if (result) onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("orders.editTitle")}</DialogTitle>
          <DialogDescription>{t("orders.editDescription")}</DialogDescription>
        </DialogHeader>
        <form
          id="order-edit-form"
          className="flex min-h-0 flex-col gap-4 md:gap-2"
          onSubmit={form.handleSubmit(submit)}
        >
          <Controller
            name="name"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid || undefined}>
                <FieldLabel htmlFor="order-edit-name">{t("orders.name")}</FieldLabel>
                <Input
                  {...field}
                  id="order-edit-name"
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          {editsSalesChannel && (
            <Controller
              name="salesChannel"
              control={form.control}
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor="order-edit-sales-channel">{t("salesChannels.label")}</FieldLabel>
                  <SalesChannelSelect
                    id="order-edit-sales-channel"
                    value={field.value ?? null}
                    onChange={field.onChange}
                  />
                </Field>
              )}
            />
          )}
          <Field data-invalid={!!form.formState.errors.lines || undefined}>
            <FieldLabel>{t("orders.lines")}</FieldLabel>
            <ul className="flex max-h-[40svh] flex-col divide-y divide-border overflow-y-auto rounded-lg bg-foreground/6">
              {fields.map((lineField, index) => (
                <Controller
                  key={lineField.id}
                  name={`lines.${index}.quantity`}
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <li className="flex flex-col gap-1 px-2.5 py-1.5">
                      <div className="flex items-center gap-2 max-md:flex-wrap">
                        <span className="min-w-0 flex-1 truncate text-sm max-md:basis-full max-md:whitespace-normal">
                          {orderLineLabel(lineField)}
                          {lineField.condition && (
                            <span className="ml-1.5 text-xs text-foreground/70">
                              {lineField.condition}
                            </span>
                          )}
                          {lineField.isFoil && <FoilFinishBadge className="ml-1.5" />}
                        </span>
                        <Input
                          className="w-28 max-md:flex-1"
                          placeholder={t("orders.orderRefPlaceholder")}
                          aria-label={t("orders.orderRefInputLabel", {
                            name: lineField.name,
                          })}
                          {...form.register(`lines.${index}.orderRef`, {
                            setValueAs: (value: unknown) =>
                              typeof value === "string"
                                ? value.trim() || null
                                : value,
                          })}
                        />
                        <Input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={ORDER_LINE_QUANTITY_MAX}
                          className="w-20 tabular-nums"
                          aria-label={t("orders.quantityLabel", {
                            name: lineField.name,
                          })}
                          aria-invalid={!!fieldState.error}
                          name={field.name}
                          ref={field.ref}
                          onBlur={field.onBlur}
                          value={Number.isNaN(field.value) ? "" : field.value}
                          onChange={(event) =>
                            field.onChange(event.target.valueAsNumber)
                          }
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={t("orders.removeLine", {
                            name: lineField.name,
                          })}
                          onClick={() => remove(index)}
                        >
                          <IconTrash />
                        </Button>
                      </div>
                      {fieldState.error && <FieldError errors={[fieldState.error]} />}
                    </li>
                  )}
                />
              ))}
            </ul>
            {form.formState.errors.lines?.message && (
              <FieldError errors={[form.formState.errors.lines]} />
            )}
          </Field>
          <Controller
            name="cardsToAdd"
            control={form.control}
            render={({ field }) => (
              <Field>
                <FieldLabel htmlFor="order-edit-add">{t("orders.addCardsLabel")}</FieldLabel>
                <Textarea
                  {...field}
                  id="order-edit-add"
                  rows={3}
                  className="font-mono"
                  placeholder={t("orders.addCardsPlaceholder")}
                />
                <FieldDescription>{t("orders.addCardsHint")}</FieldDescription>
                <div>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={linesToAdd.length === 0}
                    onClick={addCards}
                  >
                    <IconPlus />
                    {t("orders.addCards")}
                  </Button>
                </div>
              </Field>
            )}
          />
        </form>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            {t("actions.back")}
          </Button>
          <Button
            type="submit"
            form="order-edit-form"
            disabled={form.formState.isSubmitting}
          >
            {form.formState.isSubmitting && (
              <IconLoader2 className="animate-spin motion-reduce:animate-none" />
            )}
            {t("orders.saveEdit")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
