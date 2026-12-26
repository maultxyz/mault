import { loadPublicResource } from "@/features/landing/api/load-public-resource";
import type {
  PublicPricing,
  PublicPricingRequest,
  PublicPricingState,
} from "@/lib/interfaces/plan-pricing";
import { useEffect, useState } from "react";

export function usePublicPricing(): PublicPricingRequest {
  const [pricingState, setPricingState] = useState<PublicPricingState>({ status: "loading" });
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let cancelled = false;

    loadPublicResource<PublicPricing>("/api/public/pricing")
      .then((res) => {
        if (cancelled) return;
        setPricingState(
          res.data
            ? { status: "loaded", pricing: res.data }
            : { status: "failed", isRetrying: false },
        );
      })
      .catch(() => {
        if (!cancelled) setPricingState({ status: "failed", isRetrying: false });
      });

    return () => {
      cancelled = true;
    };
  }, [retryCount]);

  const retry = () => {
    setPricingState({ status: "failed", isRetrying: true });
    setRetryCount((count) => count + 1);
  };

  return { pricingState, retry };
}
