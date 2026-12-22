import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useBuildSetup } from "@/features/build/api/use-build-setup";
import { buildGuideVersion } from "@/features/build/lib/build-guide-versions";
import { BUILD_GUIDE_VERSIONS } from "@/lib/constants/build";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function BuildGuideVersionSelect() {
  const { t } = useTranslation("build");
  const { guideVersion, updateSetup } = useBuildSetup();
  const selectId = useId();
  const selected = buildGuideVersion(guideVersion);

  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <Label htmlFor={selectId}>{t("hero.version.label")}</Label>
      <Select
        value={selected.key}
        onValueChange={(key) => key && updateSetup({ guideVersion: key })}
      >
        <SelectTrigger id={selectId} className="min-w-32">
          <SelectValue>
            {t("hero.version.option", { version: selected.label })}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {BUILD_GUIDE_VERSIONS.map((version, index) => (
            <SelectItem key={version.key} value={version.key}>
              {index === 0
                ? t("hero.version.latestOption", { version: version.label })
                : t("hero.version.option", { version: version.label })}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <p className="w-full text-sm/relaxed text-foreground/70">
        {t("hero.filesVersion", { version: selected.label })}
      </p>
    </div>
  );
}
