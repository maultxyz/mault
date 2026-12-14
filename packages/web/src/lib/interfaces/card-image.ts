export interface CardImageProps {
  src: string | null | undefined;
  placeholderSrc?: string;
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
