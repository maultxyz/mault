import type { InvalidPricingField } from "@/lib/interfaces/business";
import { useEffect, useRef, useState } from "react";

export function useFocusInvalidPricingField(isShown: (field: InvalidPricingField) => boolean) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [invalidField, setInvalidField] = useState<InvalidPricingField | null>(null);
  const isInvalidFieldShown = invalidField !== null && isShown(invalidField);

  useEffect(() => {
    if (!isInvalidFieldShown) return;
    const control = containerRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    control?.scrollIntoView({ block: "center" });
    control?.focus({ preventScroll: true });
    setInvalidField(null);
  }, [isInvalidFieldShown]);

  return { containerRef, setInvalidField };
}
