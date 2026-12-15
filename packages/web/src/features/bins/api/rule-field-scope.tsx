import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { isBinCopyRuleField, type FieldMeta } from "@magic-vault/shared";
import { createContext, useContext, useMemo, type ReactNode } from "react";

const OffersBinCopyFieldsContext = createContext(true);

export function CardOnlyRuleFields({ children }: { children: ReactNode }) {
  return (
    <OffersBinCopyFieldsContext.Provider value={false}>
      {children}
    </OffersBinCopyFieldsContext.Provider>
  );
}

export function useOfferedRuleFieldDefinitions(): FieldMeta[] {
  const { ruleFieldDefinitions } = useBinConfigs();
  const offersBinCopyFields = useContext(OffersBinCopyFieldsContext);
  return useMemo(
    () =>
      offersBinCopyFields
        ? ruleFieldDefinitions
        : ruleFieldDefinitions.filter((meta) => !isBinCopyRuleField(meta.field)),
    [offersBinCopyFields, ruleFieldDefinitions],
  );
}
