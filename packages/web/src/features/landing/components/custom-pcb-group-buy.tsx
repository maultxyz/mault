import { buttonVariants } from "@/components/ui/button";
import {
  CUSTOM_PCB_GROUP_BUY_GOAL_USD,
  CUSTOM_PCB_GROUP_BUY_PRE_ORDER_USD,
  MARKETING_CARD_CLASS,
} from "@/lib/constants/landing";
import { CUSTOM_PCB_GROUP_BUY_URL } from "@/lib/constants/links";
import { cn } from "@/lib/utils";
import { IconCheck, IconCircleCheck, IconCpu, IconExternalLink } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function LandingCustomPcbGroupBuy() {
  const { t, i18n } = useTranslation("landing");
  const formatUsd = (amount: number) =>
    new Intl.NumberFormat(i18n.language, { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(amount);
  const replacedParts = t("customPcbGroupBuy.replacedParts", { returnObjects: true }) as string[];

  return (
    <div className={cn(MARKETING_CARD_CLASS, "w-full max-w-4xl gap-6 text-left md:flex-row md:items-center md:gap-10")}>
      <div className="flex flex-1 flex-col gap-3">
        <p className="inline-flex items-center gap-2 font-heading text-sm font-medium tracking-widest text-primary uppercase">
          <IconCpu aria-hidden className="size-5" />
          {t("customPcbGroupBuy.eyebrow")}
        </p>
        <h2 className="font-heading text-2xl font-semibold tracking-tight text-balance">
          {t("customPcbGroupBuy.title")}
        </h2>
        <p className="text-sm/relaxed text-foreground/70">
          {t("customPcbGroupBuy.description")}
        </p>
        <dl className="mt-1 grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-0.5 rounded-lg bg-foreground/6 px-4 py-3">
            <dt className="text-sm text-foreground/70">{t("customPcbGroupBuy.preOrderLabel")}</dt>
            <dd className="font-heading text-2xl font-semibold tabular-nums">{formatUsd(CUSTOM_PCB_GROUP_BUY_PRE_ORDER_USD)}</dd>
          </div>
          <div className="flex flex-col gap-0.5 rounded-lg bg-foreground/6 px-4 py-3">
            <dt className="flex items-center gap-1.5 text-sm text-foreground/70">
              <IconCircleCheck aria-hidden className="size-4 shrink-0 text-success-foreground" />
              {t("customPcbGroupBuy.goalLabel")}
            </dt>
            <dd className="font-heading text-2xl font-semibold tabular-nums">{formatUsd(CUSTOM_PCB_GROUP_BUY_GOAL_USD)}</dd>
          </div>
        </dl>
        <p className="text-sm/relaxed text-foreground/70">
          {t("customPcbGroupBuy.goalReachedNote", { goal: formatUsd(CUSTOM_PCB_GROUP_BUY_GOAL_USD) })}
        </p>
        <a
          href={CUSTOM_PCB_GROUP_BUY_URL}
          target="_blank"
          rel="noreferrer"
          className={cn(buttonVariants({ variant: "default", size: "lg" }), "mt-2 gap-2 self-start")}
        >
          {t("customPcbGroupBuy.cta")}
          <IconExternalLink aria-hidden className="size-4" />
        </a>
      </div>

      <div className="flex flex-col gap-3 md:w-80">
        <p className="font-heading text-sm font-semibold">
          {t("customPcbGroupBuy.replacesHeading")}
        </p>
        <ul className="flex flex-col gap-2">
          {replacedParts.map((part) => (
            <li key={part} className="flex items-start gap-2 text-sm/relaxed text-foreground/70">
              <IconCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
              {part}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
