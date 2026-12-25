import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useScanLanguageChoice } from "@/features/scanner/api/use-scan-language-choice";
import { ScanLanguageMenuItems } from "@/features/scanner/components/scan-language-menu-items";
import { MOBILE_SCAN_CHIP_CLASS } from "@/lib/constants/scanner";
import { useTranslation } from "react-i18next";

export function MobileScanLanguageChip() {
  const { t } = useTranslation("scanner");
  const choice = useScanLanguageChoice();
  if (!choice) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            aria-label={`${t("scannerControls.languageMenu")}: ${choice.summary}`}
            className={MOBILE_SCAN_CHIP_CLASS}
          >
            <span className="max-w-32 truncate">{choice.summary}</span>
          </button>
        }
      />
      <DropdownMenuContent align="start" className="w-64">
        <ScanLanguageMenuItems choice={choice} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
