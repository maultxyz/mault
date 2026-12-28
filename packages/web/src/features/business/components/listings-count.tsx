import { LISTINGS_COUNT_LINK_CLASS } from "@/lib/constants/listings";
import type { ListingCountProps } from "@/lib/interfaces/listings";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function ListingCount({ count, path, label }: ListingCountProps) {
  const { i18n } = useTranslation();
  const formattedCount = count.toLocaleString(i18n.language);
  if (count === 0 || !path) {
    return <span className={count === 0 ? "text-foreground/70 tabular-nums" : "font-medium tabular-nums"}>{formattedCount}</span>;
  }
  return (
    <Link to={path} aria-label={label} className={LISTINGS_COUNT_LINK_CLASS}>
      {formattedCount}
    </Link>
  );
}
