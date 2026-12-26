import { DropdownMenuSub, DropdownMenuSubContent } from "@/components/ui/dropdown-menu";
import { useScanLanguageChoice } from "@/features/scanner/api/use-scan-language-choice";
import { ScanLanguageMenuItems } from "@/features/scanner/components/scan-language-menu-items";
import { ScanOptionsSubmenuTrigger } from "@/features/scanner/components/scan-options-submenu-trigger";
import { IconLanguage } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function ScanLanguageSubmenu() {
  const { t } = useTranslation("scanner");
  const choice = useScanLanguageChoice();
  if (!choice) return null;
  return (
    <DropdownMenuSub>
      <ScanOptionsSubmenuTrigger
        icon={<IconLanguage />}
        label={t("scannerControls.languageMenu")}
        value={choice.summary}
      />
      <DropdownMenuSubContent className="w-64">
        <ScanLanguageMenuItems choice={choice} />
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}
