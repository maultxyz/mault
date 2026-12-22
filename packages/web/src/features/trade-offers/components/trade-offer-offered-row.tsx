import { CardImage } from "@/components/card-image";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { TradeOfferOfferedRowProps } from "@/lib/interfaces/trade-offers";
import {
  CARD_CONDITIONS,
  CARD_LANGUAGES,
  LANGUAGE_LABELS,
  TRADE_OFFER_CARD_QUANTITY_MAX,
  isCardCondition,
  isCardLanguage,
} from "@magic-vault/shared";
import { IconTrash } from "@tabler/icons-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function TradeOfferOfferedRow({
  draft,
  priceLabel,
  layout = "compact",
  defaultLanguage,
  onChange,
  onRemove,
}: TradeOfferOfferedRowProps) {
  const { t } = useTranslation("cards");
  const { t: tCommon } = useTranslation("common");
  const foilId = useId();
  const { option } = draft;
  const selectedLanguage = draft.language ?? defaultLanguage ?? "";

  const setLine = [option.setName || option.setCode.toUpperCase(), option.collectorNumber ? `#${option.collectorNumber}` : null]
    .filter(Boolean)
    .join(" · ");
  const controls = (
    <>
      <Input
        type="number"
        inputMode="numeric"
        min={1}
        max={TRADE_OFFER_CARD_QUANTITY_MAX}
        value={draft.quantity}
        aria-label={t("tradeOffers.quantityFor", { name: option.name })}
        className="w-16 max-md:w-20"
        onChange={(event) => {
          const quantity = Math.min(
            Math.max(Number.parseInt(event.target.value, 10) || 1, 1),
            TRADE_OFFER_CARD_QUANTITY_MAX,
          );
          onChange({ ...draft, quantity });
        }}
      />
      <Select
        value={draft.condition}
        onValueChange={(next) => {
          if (isCardCondition(next)) onChange({ ...draft, condition: next });
        }}
      >
        <SelectTrigger
          className="max-md:min-w-0 max-md:flex-1 md:w-44"
          aria-label={t("tradeOffers.conditionFor", { name: option.name })}
        >
          <SelectValue>{t(`condition.names.${draft.condition}`)}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {CARD_CONDITIONS.map((condition) => (
            <SelectItem key={condition} value={condition}>
              {t(`condition.names.${condition}`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {defaultLanguage != null && (
        <Select
          value={selectedLanguage}
          onValueChange={(next) => {
            if (isCardLanguage(next)) {
              onChange({ ...draft, language: next === defaultLanguage ? undefined : next });
            }
          }}
        >
          <SelectTrigger
            className="max-md:min-w-0 max-md:flex-1 md:w-36"
            aria-label={t("tradeOffers.languageFor", { name: option.name })}
          >
            <SelectValue>{LANGUAGE_LABELS[selectedLanguage] ?? selectedLanguage}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {CARD_LANGUAGES.map((language) => (
              <SelectItem key={language} value={language}>
                {LANGUAGE_LABELS[language] ?? language}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      <span className="flex items-center gap-1.5 pl-1">
        <Checkbox
          id={foilId}
          checked={draft.isFoil}
          onCheckedChange={(checked) => onChange({ ...draft, isFoil: checked === true })}
        />
        <label htmlFor={foilId} className="text-control max-md:flex max-md:min-h-11 max-md:items-center max-md:pr-1">
          {t("foil")}
        </label>
      </span>
    </>
  );

  if (layout === "cart") {
    return (
      <li className="flex gap-3 rounded-lg bg-foreground/6 p-2.5">
        <div className="aspect-[2.5/3.5] w-24 shrink-0 overflow-hidden rounded-md md:w-28">
          <CardImage src={option.imageUrl ?? ""} alt={option.name} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex items-start gap-2">
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="text-control font-medium">{option.name}</span>
              <span className="text-xs text-foreground/70">{setLine}</span>
            </div>
            {priceLabel != null && (
              <span className="shrink-0 text-control font-medium tabular-nums">{priceLabel}</span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">{controls}</div>
          <div className="mt-auto flex items-center">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="ml-auto"
              aria-label={tCommon("a11y.removeItem", { name: option.name })}
              onClick={onRemove}
            >
              <IconTrash />
            </Button>
          </div>
        </div>
      </li>
    );
  }

  return (
    <li className="flex flex-col gap-2 p-2">
      <div className="flex items-center gap-2.5">
        <img
          src={option.imageUrl ?? ""}
          alt=""
          className="aspect-[2.5/3.5] w-10 shrink-0 rounded-sm bg-muted object-cover"
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-control font-medium">{option.name}</span>
          <span className="truncate text-xs text-foreground/70">
            {setLine}
          </span>
        </div>
        {priceLabel != null && (
          <span className="shrink-0 text-control font-medium tabular-nums">{priceLabel}</span>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={tCommon("a11y.removeItem", { name: option.name })}
          onClick={onRemove}
        >
          <IconTrash />
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 md:pl-12.5">
        {controls}
      </div>
    </li>
  );
}
