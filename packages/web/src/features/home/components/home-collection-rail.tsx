import { CardImage } from "@/components/card-image";
import { PrivateLockIcon } from "@/components/private-lock-icon";
import { collectionViewPath } from "@/lib/constants/collections";
import {
  HOME_COLLECTION_RAIL_COUNT,
  HOME_COLLECTION_RAIL_PREVIEW_COUNT,
} from "@/lib/constants/home";
import { LIBRARY_PATH } from "@/lib/constants/nav";
import type { HomeCollectionRailProps } from "@/lib/interfaces/home";
import { IconAlbum } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function HomeCollectionRail({ collections }: HomeCollectionRailProps) {
  const { t } = useTranslation("home");
  const { t: tCollections } = useTranslation("collections");
  const recentCollections = [...collections]
    .sort(
      (left, right) =>
        new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime(),
    )
    .slice(0, HOME_COLLECTION_RAIL_COUNT);

  if (recentCollections.length === 0) return null;

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-base font-semibold text-foreground">
          {t("jumpBackIn")}
        </h2>
        <Link
          to={LIBRARY_PATH}
          className="text-sm font-semibold text-primary hover:underline"
        >
          {t("seeAllCollections")}
        </Link>
      </div>
      <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1">
        {recentCollections.map((collection) => {
          const previews = collection.previewImages.slice(
            0,
            HOME_COLLECTION_RAIL_PREVIEW_COUNT,
          );
          return (
            <li key={collection.guid} className="w-44 shrink-0 snap-start">
              <Link
                to={collectionViewPath(collection.guid)}
                className="flex flex-col gap-3 rounded-card border bg-card p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <span aria-hidden className="flex h-14 items-center">
                  {previews.length === 0 ? (
                    <span className="grid h-14 w-10 place-items-center rounded-sm bg-muted text-foreground/70">
                      <IconAlbum className="size-5" />
                    </span>
                  ) : (
                    previews.map((src, index) => (
                      <span
                        key={`${index}-${src}`}
                        className="relative -ml-3.5 h-14 w-10 shrink-0 overflow-hidden rounded-sm ring-1 ring-card first:ml-0"
                        style={{ zIndex: previews.length - index }}
                      >
                        <CardImage src={src} alt="" />
                      </span>
                    ))
                  )}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="flex min-w-0 items-center gap-1">
                    <span className="truncate text-sm font-semibold text-foreground">
                      {collection.name}
                    </span>
                    <PrivateLockIcon isPrivate={collection.isPrivate} />
                  </span>
                  <span className="truncate text-xs text-foreground/70">
                    {[
                      collection.game?.name,
                      tCollections("page.cardCount", {
                        count: collection.cardCount,
                      }),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
