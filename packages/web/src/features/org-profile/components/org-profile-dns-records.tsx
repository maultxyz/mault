import { Button } from "@/components/ui/button";
import { copyWithToast } from "@/lib/clipboard";
import type {
  OrgProfileCopyValueProps,
  OrgProfileDnsRecordsProps,
} from "@/lib/interfaces/org-profile";
import { IconCopy } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

function CopyValue({ label, copyLabel, value }: OrgProfileCopyValueProps) {
  const { t } = useTranslation("org-profile");
  return (
    <div className="flex min-w-0 items-start gap-2">
      <dl className="flex min-w-0 flex-1 flex-col gap-0.5">
        <dt className="text-xs text-foreground/70">{label}</dt>
        <dd className="break-all font-mono text-xs">{value}</dd>
      </dl>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={copyLabel}
        onClick={() => void copyWithToast(value, t("link.copied"), t("link.copyFailed"))}
      >
        <IconCopy />
      </Button>
    </div>
  );
}

export function OrgProfileDnsRecords({ records }: OrgProfileDnsRecordsProps) {
  const { t } = useTranslation("org-profile");
  return (
    <ul className="flex flex-col gap-2" aria-label={t("domains.custom.recordsLabel")}>
      {records.map((record) => (
        <li
          key={`${record.type}:${record.name}`}
          className="flex flex-col gap-2 rounded-lg bg-foreground/6 p-3"
        >
          <p className="text-xs font-semibold">
            {t("domains.custom.recordType", { type: record.type })}
          </p>
          <CopyValue
            label={t("domains.custom.recordName")}
            copyLabel={t("domains.custom.copyName", { type: record.type })}
            value={record.name}
          />
          <CopyValue
            label={t("domains.custom.recordValue")}
            copyLabel={t("domains.custom.copyValue", { type: record.type })}
            value={record.value}
          />
        </li>
      ))}
    </ul>
  );
}
