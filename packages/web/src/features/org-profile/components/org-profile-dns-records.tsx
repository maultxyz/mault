import { Button } from "@/components/ui/button";
import { copyWithToast } from "@/lib/clipboard";
import type {
  OrgProfileCopyValueProps,
  OrgProfileDnsRecordsProps,
} from "@/lib/interfaces/org-profile";
import { IconCopy } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

function CopyValue({ copyLabel, value }: OrgProfileCopyValueProps) {
  const { t } = useTranslation("org-profile");
  return (
    <div className="flex min-w-0 items-center gap-1">
      <span className="min-w-0 flex-1 break-all font-mono text-xs">{value}</span>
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

export function OrgProfileDnsRecords({ hostname, records }: OrgProfileDnsRecordsProps) {
  const { t } = useTranslation("org-profile");
  return (
    <div className="flex flex-col gap-3 rounded-lg bg-foreground/6 p-3 md:p-4">
      <p className="text-sm">
        {t("domains.custom.recordsIntro", { hostname })}
      </p>
      <table className="w-full table-fixed border-separate border-spacing-y-1 text-left text-sm">
        <caption className="sr-only">{t("domains.custom.recordsLabel")}</caption>
        <thead>
          <tr className="text-xs text-foreground/70">
            <th scope="col" className="w-20 px-2.5 pb-0.5 font-normal md:w-28">
              {t("domains.custom.recordTypeColumn")}
            </th>
            <th scope="col" className="px-2.5 pb-0.5 font-normal">
              {t("domains.custom.recordHost")}
            </th>
            <th scope="col" className="px-2.5 pb-0.5 font-normal">
              {t("domains.custom.recordTarget")}
            </th>
          </tr>
        </thead>
        <tbody>
          {records.map((record) => (
            <tr key={`${record.type}:${record.name}`} className="bg-card">
              <td className="rounded-l-md px-2.5 py-1.5 align-middle font-mono text-xs">{record.type}</td>
              <td className="px-2.5 py-1.5 align-middle">
                <CopyValue
                  copyLabel={t("domains.custom.copyHost", { type: record.type })}
                  value={record.name}
                />
              </td>
              <td className="rounded-r-md px-2.5 py-1.5 align-middle">
                <CopyValue
                  copyLabel={t("domains.custom.copyTarget", { type: record.type })}
                  value={record.value}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
