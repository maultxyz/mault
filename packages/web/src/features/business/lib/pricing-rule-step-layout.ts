import type { PricingRuleStepLayout } from "@/lib/interfaces/business";
import { createContext } from "react";

export const PricingRuleStepLayoutContext = createContext<PricingRuleStepLayout>("cards");
