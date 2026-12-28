import { z } from "zod";
import {
  ORG_EVENT_DESCRIPTION_MAX_LENGTH,
  ORG_EVENT_ACTIVITIES,
  ORG_EVENT_KINDS,
  ORG_EVENT_KIND_FIELDS,
  ORG_EVENT_LOCATION_MAX_LENGTH,
  ORG_EVENT_MAX_DAYS,
  ORG_EVENT_MAX_PLAYERS_PATTERN,
  ORG_EVENT_PRIZES_MAX_LENGTH,
  ORG_EVENT_REPEATS,
  ORG_EVENT_SHORT_DETAIL_MAX_LENGTH,
  ORG_EVENT_TIME_PATTERN,
  ORG_EVENT_TIME_ZONE_MAX_LENGTH,
  ORG_EVENT_TITLE_MAX_LENGTH,
} from "../constants/org-events.constant";
import { ORG_PROFILE_LINK_URL_MAX_LENGTH } from "../constants/org-profiles.constant";
import { formValidationMessage } from "../form-validation";
import { addCalendarDays, isCalendarDay, isKnownTimeZone } from "../org-events";
import { isHttpWebUrl, withWebUrlScheme } from "./org-profiles.schema";

const optionalText = (max: number) =>
  z.string().trim().max(max, formValidationMessage("textTooLong", { max }));

const optionalTime = z
  .string()
  .refine((time) => time === "" || ORG_EVENT_TIME_PATTERN.test(time), formValidationMessage("eventTimeInvalid"));

const optionalDay = z
  .string()
  .refine((day) => day === "" || isCalendarDay(day), formValidationMessage("eventDateRequired"));

export const orgEventFormSchema = z
  .object({
    kind: z.enum(ORG_EVENT_KINDS),
    title: z
      .string()
      .trim()
      .min(1, formValidationMessage("nameRequired"))
      .max(
        ORG_EVENT_TITLE_MAX_LENGTH,
        formValidationMessage("nameTooLong", { max: ORG_EVENT_TITLE_MAX_LENGTH }),
      ),
    description: optionalText(ORG_EVENT_DESCRIPTION_MAX_LENGTH),
    location: optionalText(ORG_EVENT_LOCATION_MAX_LENGTH),
    url: z
      .string()
      .transform(withWebUrlScheme)
      .pipe(
        z
          .string()
          .max(ORG_PROFILE_LINK_URL_MAX_LENGTH, formValidationMessage("shortLinkTargetInvalid"))
          .refine((url) => url === "" || isHttpWebUrl(url), formValidationMessage("shortLinkTargetInvalid")),
      ),
    startsOn: z.string().refine(isCalendarDay, formValidationMessage("eventDateRequired")),
    endsOn: optionalDay,
    game: optionalText(ORG_EVENT_SHORT_DETAIL_MAX_LENGTH),
    format: optionalText(ORG_EVENT_SHORT_DETAIL_MAX_LENGTH),
    entryFee: optionalText(ORG_EVENT_SHORT_DETAIL_MAX_LENGTH),
    prizes: optionalText(ORG_EVENT_PRIZES_MAX_LENGTH),
    maxPlayers: z
      .string()
      .trim()
      .refine(
        (players) => players === "" || ORG_EVENT_MAX_PLAYERS_PATTERN.test(players),
        formValidationMessage("eventMaxPlayersInvalid"),
      ),
    booth: optionalText(ORG_EVENT_SHORT_DETAIL_MAX_LENGTH),
    activities: z.array(z.enum(ORG_EVENT_ACTIVITIES)).max(ORG_EVENT_ACTIVITIES.length),
    startTime: optionalTime,
    endTime: optionalTime,
    timeZone: z.string().max(ORG_EVENT_TIME_ZONE_MAX_LENGTH).refine(isKnownTimeZone),
    repeats: z.enum(ORG_EVENT_REPEATS),
    repeatsUntil: optionalDay,
  })
  .superRefine((event, context) => {
    if (event.endTime && !event.startTime) {
      context.addIssue({
        code: "custom",
        path: ["startTime"],
        message: formValidationMessage("eventStartTimeRequired"),
      });
    }
    const allowsSeveralDays = ORG_EVENT_KIND_FIELDS[event.kind].includes("endsOn");
    if (allowsSeveralDays && event.endsOn && isCalendarDay(event.startsOn)) {
      const lastPossibleDay = addCalendarDays(event.startsOn, ORG_EVENT_MAX_DAYS - 1);
      if (event.endsOn < event.startsOn || event.endsOn > lastPossibleDay) {
        context.addIssue({
          code: "custom",
          path: ["endsOn"],
          message: formValidationMessage("eventEndDateInvalid", { max: ORG_EVENT_MAX_DAYS }),
        });
      }
    }
    if (event.repeats !== "none" && event.repeatsUntil && event.repeatsUntil < event.startsOn) {
      context.addIssue({
        code: "custom",
        path: ["repeatsUntil"],
        message: formValidationMessage("eventRepeatEndTooEarly"),
      });
    }
  });
