import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { useRulesData } from "@/features/rules/api/use-rules-data";
import { SortTestSheet } from "@/features/rules/components/sort-test-sheet";
import type { CardSortTestRowProps, SortTestSubject } from "@/lib/interfaces/rules";

export function CardSortTestRow({ collection, subject }: CardSortTestRowProps) {
  const { t } = useTranslation();
  const { activeSet, bins, binFieldDefinitions } = useRulesData(collection);
  const [testedSubject, setTestedSubject] = useState<SortTestSubject | null>(null);
  if (!collection.game || !activeSet?.isActive) return null;
  return (
    <>
      <ListGroup>
        <ListRow
          icon="test"
          title={t("rules.sortTest.cardButton")}
          subtitle={activeSet.name}
          onPress={() => setTestedSubject({ ...subject, isCardInCollection: true })}
        />
      </ListGroup>
      <SortTestSheet
        subject={testedSubject}
        bins={bins}
        binSet={activeSet}
        fieldDefinitions={binFieldDefinitions}
        collectionGuid={collection.guid}
        onClose={() => setTestedSubject(null)}
      />
    </>
  );
}
