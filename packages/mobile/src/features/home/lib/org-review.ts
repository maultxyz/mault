import { isPreviousDayYesterday, type OrgOverviewCard } from "@magic-vault/shared";
import { router } from "expo-router";
import type { TFunction } from "i18next";
import { readReviewLayout } from "@/lib/review-layout";

export function openOrgReview(firstReviewCard: Pick<OrgOverviewCard, "scanId" | "collectionGuid"> | undefined): void {
  if (!firstReviewCard) {
    router.navigate("/collections");
    return;
  }
  const { scanId, collectionGuid } = firstReviewCard;
  if (readReviewLayout() === "grid") router.push({ pathname: "/review-grid", params: { guid: collectionGuid } });
  else router.push({ pathname: "/card/[scanId]", params: { scanId, guid: collectionGuid, review: "1" } });
}

export function valueChangeCaption(previousDay: string | null | undefined, t: TFunction, locale: string): string {
  if (!previousDay) return "";
  if (isPreviousDayYesterday(previousDay)) return t("home.hero.sinceYesterday");
  return t("home.hero.sinceDate", {
    date: new Date(`${previousDay}T00:00:00Z`).toLocaleDateString(locale, {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }),
  });
}
