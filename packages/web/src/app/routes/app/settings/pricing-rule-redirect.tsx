import { pricingRulePath } from "@/lib/constants/business";
import { Navigate, useParams } from "react-router-dom";

export default function LegacyPricingRuleRedirect() {
  const { ruleId = "" } = useParams();
  return <Navigate to={pricingRulePath(ruleId)} replace />;
}
