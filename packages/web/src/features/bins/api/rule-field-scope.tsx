import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { useCollections } from "@/features/collections/api/use-collections";
import type { RuleFieldScope } from "@/lib/interfaces/bins";
import { isBinCopyRuleField, type FieldMeta } from "@magic-vault/shared";
import { createContext, useContext, useMemo, type ReactNode } from "react";

const OffersBinCopyFieldsContext = createContext(true);
const RuleFieldScopeContext = createContext<RuleFieldScope | null>(null);

export function CardOnlyRuleFields({ children }: { children: ReactNode }) {
  return (
    <OffersBinCopyFieldsContext.Provider value={false}>
      {children}
    </OffersBinCopyFieldsContext.Provider>
  );
}

export function RuleFieldScopeProvider({
  scope,
  children,
}: {
  scope: RuleFieldScope;
  children: ReactNode;
}) {
  return (
    <RuleFieldScopeContext.Provider value={scope}>
      {children}
    </RuleFieldScopeContext.Provider>
  );
}

export function useRuleFieldDefinitions(): FieldMeta[] {
  const { ruleFieldDefinitions } = useBinConfigs();
  return useContext(RuleFieldScopeContext)?.fieldDefinitions ?? ruleFieldDefinitions;
}

export function useRuleCardLanguage(): string | undefined {
  const { activeCollection } = useCollections();
  const scope = useContext(RuleFieldScopeContext);
  return scope ? scope.cardLanguage : activeCollection?.lang;
}

export function useOfferedRuleFieldDefinitions(): FieldMeta[] {
  const ruleFieldDefinitions = useRuleFieldDefinitions();
  const offersBinCopyFields = useContext(OffersBinCopyFieldsContext);
  return useMemo(
    () =>
      offersBinCopyFields
        ? ruleFieldDefinitions
        : ruleFieldDefinitions.filter((meta) => !isBinCopyRuleField(meta.field)),
    [offersBinCopyFields, ruleFieldDefinitions],
  );
}
