import { loadPublicResource } from "@/features/landing/api/load-public-resource";
import type { PublicPricing, PublicPricingState } from "@/lib/interfaces/plan-pricing";
import { useEffect, useState } from "react";

export function usePublicPricing(): PublicPricingState {
  const [state, setState] = useState<PublicPricingState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;

    loadPublicResource<PublicPricing>("/api/public/pricing")
      .then((res) => {
        if (cancelled) return;
        setState(res.data ? { status: "loaded", pricing: res.data } : { status: "failed" });
      })
      .catch(() => {
        if (!cancelled) setState({ status: "failed" });
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
