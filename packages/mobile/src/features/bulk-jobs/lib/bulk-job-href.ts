import { bulkJobDestination, type BulkJob } from "@magic-vault/shared";
import type { Href } from "expo-router";
import { BUSINESS_PRICING_PATH, PRICING_CHANGES_TAB } from "@/lib/constants/business";

export function bulkJobHref(job: BulkJob): Href | null {
  const destination = bulkJobDestination(job);
  const params = { guid: destination?.guid ?? "" };
  switch (destination?.page) {
    case "intakeLot":
      return { pathname: "/business/intake/[guid]", params };
    case "collection":
      return { pathname: "/collection/[guid]", params };
    case "storageLocation":
      return { pathname: "/storage/[guid]", params };
    case "priceChanges":
      return { pathname: BUSINESS_PRICING_PATH, params: { tab: PRICING_CHANGES_TAB } };
    case undefined:
      return null;
  }
}
