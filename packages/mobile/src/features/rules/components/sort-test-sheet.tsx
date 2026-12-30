import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { SortTestResult } from "@/features/rules/components/sort-test-result";
import type { SortTestSheetProps } from "@/lib/interfaces/rules";

export function SortTestSheet({ subject, bins, binSet, fieldDefinitions, collectionGuid, onClose }: SortTestSheetProps) {
  const { t } = useTranslation();
  return (
    <Sheet
      visible={subject !== null}
      onClose={onClose}
      title={t("rules.sortTest.title")}
      description={t("rules.sortTest.cardDescription", { name: binSet?.name ?? "" })}
      scrollable
      footer={<Button variant="secondary" label={t("common.done")} onPress={onClose} />}
    >
      {subject ? (
        <SortTestResult
          subject={subject}
          bins={bins}
          binSet={binSet}
          fieldDefinitions={fieldDefinitions}
          collectionGuid={collectionGuid}
        />
      ) : null}
    </Sheet>
  );
}
