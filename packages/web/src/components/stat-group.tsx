import { CompactCount } from "@/components/compact-value";
import { IconBadge } from "@/components/icon-badge";
import type { StatGroupProps, StatTileContentProps } from "@/lib/interfaces/stat-group";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import {
  STAT_TILE_CLASS,
  STAT_TILE_COMPACT_PHONE_GRID_CLASS,
  STAT_TILE_GRID_CLASS,
  STAT_TILE_LINK_CLASS,
} from "@/lib/constants/ui";

function StatTileContent({ tile, prominent, isCompactOnPhones }: StatTileContentProps) {
  const TileIcon = tile.icon;
  return (
    <>
      <div className="flex max-w-full flex-col items-start gap-2 md:flex-row md:items-center md:gap-1.5">
        {TileIcon && (
          <IconBadge aria-hidden size="compact" className={cn("md:size-5", isCompactOnPhones && "max-md:hidden")}>
            <TileIcon className="size-4 md:size-3" />
          </IconBadge>
        )}
        <p className="flex min-w-0 items-center gap-1.5 text-xs text-foreground/70">
          {tile.labelAdornment}
          {tile.label}
        </p>
      </div>
      <div
        className={cn(
          "font-semibold tabular-nums text-foreground",
          prominent ? "text-2xl md:text-xl" : "text-lg md:text-base",
          isCompactOnPhones && "max-md:order-first max-md:text-base",
        )}
      >
        {typeof tile.value === "number" ? (
          <CompactCount value={tile.value} />
        ) : (
          (tile.value ?? "-")
        )}
      </div>
      {tile.detail !== undefined && (
        <p className={cn("text-2xs text-foreground/70", isCompactOnPhones && "max-md:hidden")}>{tile.detail ?? "-"}</p>
      )}
      {tile.secondaryDetail && (
        <p className={cn("text-2xs text-foreground/70", isCompactOnPhones && "max-md:hidden")}>
          {tile.secondaryDetail}
        </p>
      )}
    </>
  );
}

export function StatGroup({
  heading,
  isHeadingHidden = false,
  description,
  tiles,
  live,
  prominent,
  isCompactOnPhones,
  gridClassName = "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5",
  dataTour,
}: StatGroupProps) {
  const { t } = useTranslation("common");
  return (
    <section data-tour={dataTour} className="flex flex-col gap-2">
      <div className={cn("flex items-center gap-1.5", isHeadingHidden && "sr-only")}>
        <h2 className="font-heading text-base font-semibold text-foreground md:text-sm">
          {heading}
        </h2>
        {live !== undefined && (
          <>
            <span
              aria-hidden
              className={cn(
                "size-1.5 shrink-0 rounded-full",
                live
                  ? "bg-success animate-pulse motion-reduce:animate-none"
                  : "bg-muted-foreground/40",
              )}
            />
            <span className="sr-only">
              {live ? t("a11y.live") : t("a11y.notLive")}
            </span>
          </>
        )}
      </div>
      {description && <p className="-mt-1.5 text-sm text-foreground/70">{description}</p>}
      <div className={cn(STAT_TILE_GRID_CLASS, "flex-1", gridClassName, isCompactOnPhones && STAT_TILE_COMPACT_PHONE_GRID_CLASS)}>
        {tiles.map((tile) =>
          tile.to ? (
            <Link key={tile.key} to={tile.to} className={cn(STAT_TILE_CLASS, STAT_TILE_LINK_CLASS)}>
              <StatTileContent tile={tile} prominent={prominent} isCompactOnPhones={isCompactOnPhones} />
            </Link>
          ) : tile.onClick ? (
            <button
              key={tile.key}
              type="button"
              onClick={tile.onClick}
              className={cn(STAT_TILE_CLASS, STAT_TILE_LINK_CLASS)}
            >
              <StatTileContent tile={tile} prominent={prominent} isCompactOnPhones={isCompactOnPhones} />
            </button>
          ) : (
            <div key={tile.key} className={STAT_TILE_CLASS}>
              <StatTileContent tile={tile} prominent={prominent} isCompactOnPhones={isCompactOnPhones} />
              {tile.action}
            </div>
          ),
        )}
      </div>
    </section>
  );
}
