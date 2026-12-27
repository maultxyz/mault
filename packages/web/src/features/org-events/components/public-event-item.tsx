import { Badge } from "@/components/ui/badge";
import { formatEventDay, timeZonePlace } from "@/features/org-events/lib/event-format";
import { ORG_EVENT_KIND_ICONS } from "@/lib/constants/org-event-kinds";
import type { PublicEventItemProps } from "@/lib/interfaces/org-events";
import { deviceTimeZone, formatOrgEventDateRange, formatOrgEventTimeRange, timeZoneClock } from "@magic-vault/shared";
import { IconExternalLink, IconGift, IconMapPin } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function PublicEventItem({ occurrence: { event, day } }: PublicEventItemProps) {
  const { t, i18n } = useTranslation("org-profile");
  const [now] = useState(() => new Date());
  const timeRange = formatOrgEventTimeRange(event, i18n.language);
  const dateRange = formatOrgEventDateRange(event, i18n.language);
  const { details } = event;
  const facts = [
    details.game,
    details.format,
    details.entryFee && t("public.eventEntryFee", { fee: details.entryFee }),
    details.maxPlayers && t("public.eventMaxPlayers", { count: details.maxPlayers }),
    ...details.activities.map((activity) => t(`events.activities.${activity}`)),
  ].filter((fact): fact is string => !!fact);
  const KindIcon = ORG_EVENT_KIND_ICONS[event.kind];
  const isElsewhere =
    timeZoneClock(event.timeZone, now).time !== timeZoneClock(deviceTimeZone(), now).time;

  return (
    <li className="flex gap-3 py-3 first:pt-0 last:pb-0">
      <time
        dateTime={day}
        className="flex w-12 shrink-0 flex-col items-center self-start rounded-lg bg-foreground/6 py-1.5 leading-tight"
      >
        <span className="sr-only">
          {formatEventDay(day, i18n.language, { dateStyle: "full" })}
        </span>
        <span aria-hidden className="text-xs text-foreground/70">
          {formatEventDay(day, i18n.language, { month: "short" })}
        </span>
        <span aria-hidden className="text-lg font-bold tabular-nums">
          {Number(day.slice(8))}
        </span>
        <span aria-hidden className="text-xs text-foreground/70">
          {formatEventDay(day, i18n.language, { weekday: "short" })}
        </span>
      </time>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h3 className="text-sm font-semibold break-words">{event.title}</h3>
        <p className="text-xs text-foreground/70">
          {[
            dateRange,
            timeRange && isElsewhere
              ? `${timeRange} ${t("public.timeZonePlace", { place: timeZonePlace(event.timeZone) })}`
              : (timeRange ?? t("events.allDay")),
            event.repeats !== "none" && t(`events.repeats.${event.repeats}`),
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {(event.location || details.booth) && (
          <p className="flex gap-1.5 text-xs">
            <IconMapPin aria-hidden className="mt-px size-3.5 shrink-0" />
            <span className="min-w-0 break-words">
              {details.booth && (
                <strong className="font-semibold">
                  {t("public.eventBooth", { booth: details.booth })}
                </strong>
              )}
              {details.booth && event.location && " · "}
              {event.location}
            </span>
          </p>
        )}
        <ul className="flex flex-wrap items-center gap-1 pt-0.5 [&>li]:flex">
          <li>
            <Badge variant="secondary">
              <KindIcon aria-hidden />
              {t(`events.kinds.${event.kind}`)}
            </Badge>
          </li>
          {facts.map((fact) => (
            <li key={fact} className="max-w-full min-w-0">
              <Badge variant="outline" className="h-auto min-h-5 max-w-full break-words whitespace-normal">
                {fact}
              </Badge>
            </li>
          ))}
        </ul>
        {details.prizes && (
          <p className="flex gap-1.5 pt-0.5 text-xs">
            <IconGift aria-hidden className="mt-px size-3.5 shrink-0" />
            <span className="min-w-0 break-words whitespace-pre-line">
              {t("public.eventPrizes", { prizes: details.prizes })}
            </span>
          </p>
        )}
        {event.description && (
          <p className="text-xs break-words whitespace-pre-line">{event.description}</p>
        )}
        {event.url && (
          <a
            href={event.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 self-start rounded-sm py-1 text-xs font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t("public.eventMoreInfo")}
            <IconExternalLink aria-hidden className="size-3.5" />
            <span className="sr-only">
              {event.title} {t("public.opensInNewTab")}
            </span>
          </a>
        )}
      </div>
    </li>
  );
}
