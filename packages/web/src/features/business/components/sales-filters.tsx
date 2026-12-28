import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { intakeLotQueryOptions } from "@/features/business/api/business";
import { intakeLotPath } from "@/lib/constants/business";
import type { SalesBuyFilterProps, SalesDateRangeFieldsProps } from "@/lib/interfaces/business";
import { IconX } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function SalesDateRangeFields({ from, to, onChange }: SalesDateRangeFieldsProps) {
  const { t } = useTranslation("business");
  return (
    <div className="flex items-center gap-2 md:gap-1.5">
      <div className="flex min-w-0 items-center gap-1.5 max-md:flex-1 max-md:flex-col max-md:items-stretch max-md:gap-1">
        <Label htmlFor="sales-from" className="text-control">
          {t("sales.from")}
        </Label>
        <Input
          id="sales-from"
          type="date"
          value={from}
          max={to || undefined}
          onChange={(event) => onChange({ from: event.target.value, to })}
          className="w-auto max-md:w-full"
        />
      </div>
      <div className="flex min-w-0 items-center gap-1.5 max-md:flex-1 max-md:flex-col max-md:items-stretch max-md:gap-1">
        <Label htmlFor="sales-to" className="text-control">
          {t("sales.to")}
        </Label>
        <Input
          id="sales-to"
          type="date"
          value={to}
          min={from || undefined}
          onChange={(event) => onChange({ from, to: event.target.value })}
          className="w-auto max-md:w-full"
        />
      </div>
    </div>
  );
}

export function SalesBuyFilter({ buyGuid, onRemove }: SalesBuyFilterProps) {
  const { t } = useTranslation("business");
  const { data: lot } = useQuery(intakeLotQueryOptions(buyGuid));
  return (
    <span className="inline-flex max-w-full items-center gap-1 self-start rounded-lg bg-foreground/6 pr-0.5 pl-2 text-control md:self-auto">
      <Link
        to={intakeLotPath(buyGuid)}
        className="min-w-0 truncate rounded-sm underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:max-w-56"
      >
        {t("sales.buyFilter", { name: lot?.customerName ?? t("sales.buyFilterUnknown") })}
      </Link>
      <Button
        variant="ghost"
        size="icon"
        aria-label={t("sales.removeBuyFilter")}
        title={t("sales.removeBuyFilter")}
        onClick={onRemove}
      >
        <IconX />
      </Button>
    </span>
  );
}
