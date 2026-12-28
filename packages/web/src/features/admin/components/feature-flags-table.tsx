import { FeatureFlagTableRow } from "@/features/admin/components/feature-flag-table-row";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { FeatureFlagsTableProps } from "@/lib/interfaces/admin";
import { useTranslation } from "react-i18next";

export function FeatureFlagsTable({ flagKeys, ...rowProps }: FeatureFlagsTableProps) {
  const { t } = useTranslation("admin");
  return (
    <Table aria-label={t("featureFlags.listHeading")}>
      <TableHeader>
        <TableRow>
          <TableHead>{t("featureFlags.columns.feature")}</TableHead>
          <TableHead>{t("featureFlags.columns.rollout")}</TableHead>
          <TableHead className="text-right max-md:hidden">{t("featureFlags.columns.unchangedFor")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {flagKeys.map((flagKey) => (
          <FeatureFlagTableRow key={flagKey} flagKey={flagKey} {...rowProps} />
        ))}
      </TableBody>
    </Table>
  );
}
