import type { ReactNode } from "react";
export interface CardImageProps {
  src: string | null | undefined;
  placeholderSrc?: string | null;
  alt: string;
  className?: string;
  loading?: "lazy" | "eager";
  fit?: "cover" | "fill";
}

export interface ScanPhotoProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
  loading?: "lazy" | "eager";
}

export interface CardImagePreviewProps {
  image: { small?: string | null; normal?: string | null } | null | undefined;
  name: string;
  side?: "left" | "right";
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  children: ReactNode;
}
