import { Skeleton } from "@/components/ui/skeleton";
import { printPartImagesStore } from "@/features/build/lib/print-part-images-store";
import { PRINT_PART_IMAGE_SIZE_CLASS } from "@/lib/constants/build";
import type { PrintPartImagesProps } from "@/lib/interfaces/build";
import { cn } from "@/lib/utils";
import { useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";

export function PrintPartImages({
  parts,
  size = "default",
}: PrintPartImagesProps) {
  const { t } = useTranslation("build");
  const { status, images } = useSyncExternalStore(
    printPartImagesStore.subscribe,
    printPartImagesStore.getSnapshot,
    printPartImagesStore.getSnapshot,
  );

  if (status === "error") return null;
  const imageSizeClass = PRINT_PART_IMAGE_SIZE_CLASS[size];
  const listClass = size === "thumbnail" ? "flex gap-1" : "mt-1.5 flex flex-wrap gap-1.5";

  if (status === "loading") {
    return (
      <div className={listClass}>
        {parts.map((part) => (
          <Skeleton
            key={part}
            className={cn("rounded-md", imageSizeClass)}
          />
        ))}
      </div>
    );
  }

  const shown = parts.flatMap((part) => {
    const src = images[part];
    return src ? [{ part, src }] : [];
  });
  if (shown.length === 0) return null;

  return (
    <div className={listClass}>
      {shown.map(({ part, src }) => (
        <img
          key={part}
          src={src}
          alt={t("imageAlt.printPart", {
            part:
              part === "baseSupportBreakout"
                ? t("imageAlt.breakoutBaseSupport")
                : t(`printModel.parts.${part}`),
          })}
          className={cn(
            "rounded-md border bg-muted/40 object-contain",
            imageSizeClass,
          )}
        />
      ))}
    </div>
  );
}
