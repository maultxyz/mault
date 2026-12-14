import type { ShopPhotoProps } from "@/lib/interfaces/public-cards";
import { useState } from "react";

export function ShopPhoto({ src, className }: ShopPhotoProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (!src || failedSrc === src) return null;
  return <img src={src} alt="" className={className} onError={() => setFailedSrc(src)} />;
}
