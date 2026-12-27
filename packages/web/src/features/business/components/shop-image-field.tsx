import { Button } from "@/components/ui/button";
import type { ShopImageFieldProps } from "@/lib/interfaces/shop-catalogs";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { SHOP_PHOTO_MAX_UPLOAD_BYTES, SHOP_PHOTO_MIME_TYPES } from "@magic-vault/shared";
import { IconLoader2, IconPhoto, IconTrash, IconUpload } from "@tabler/icons-react";
import { useId, useRef } from "react";
import { useTranslation } from "react-i18next";

export function ShopImageField({
  imageUrl,
  copy,
  previewClassName,
  fit = "cover",
  canEdit,
  isUploading,
  isRemoving,
  onUpload,
  onRemove,
}: ShopImageFieldProps) {
  const { t } = useTranslation("business");
  const inputRef = useRef<HTMLInputElement>(null);
  const descriptionId = useId();

  const pickFile = (file: File | undefined) => {
    if (!file) return;
    if (!SHOP_PHOTO_MIME_TYPES.includes(file.type)) {
      toast.error(t("shopCatalogs.photo.wrongType"));
      return;
    }
    if (file.size > SHOP_PHOTO_MAX_UPLOAD_BYTES) {
      toast.error(t("shopCatalogs.photo.tooLarge"));
      return;
    }
    onUpload(file);
  };

  return (
    <div className="flex flex-col gap-3 rounded-lg bg-foreground/6 p-3 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className={cn(
            "flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg",
            fit === "contain" && "p-2",
            previewClassName ?? "bg-card text-foreground/70",
          )}>
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={copy.previewAlt}
              className={cn("size-full", fit === "contain" ? "object-contain" : "object-cover")}
            />
          ) : (
            <IconPhoto className="size-5" aria-hidden />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          {copy.title && <p className="text-control font-medium">{copy.title}</p>}
          <p id={descriptionId} className="text-xs text-foreground/70">
            {copy.formats}
          </p>
        </div>
      </div>
      {canEdit && (
        <div className="flex shrink-0 gap-1.5">
          <input
            ref={inputRef}
            type="file"
            accept={SHOP_PHOTO_MIME_TYPES.join(",")}
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(event) => {
              pickFile(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
          <Button
            variant="outline"
            className="max-sm:flex-1"
            aria-label={imageUrl ? copy.replaceLabel : copy.uploadLabel}
            aria-describedby={descriptionId}
            disabled={isUploading}
            onClick={() => inputRef.current?.click()}
          >
            {isUploading ? <IconLoader2 className="animate-spin motion-reduce:animate-none" /> : <IconUpload />}
            {imageUrl ? t("shopCatalogs.photo.replace") : copy.upload}
          </Button>
          {imageUrl && (
            <Button
              variant="outline"
              size="icon"
              aria-label={copy.remove}
              disabled={isRemoving}
              onClick={onRemove}
            >
              <IconTrash />
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
