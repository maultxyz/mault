import { GuideHero } from "@/components/guide/guide-hero";
import { GuideTableOfContents } from "@/components/guide/guide-table-of-contents";
import { GuidePrintButton } from "@/components/guide/guide-print-button";
import { Button } from "@/components/ui/button";
import { useBuildResumeTarget } from "@/features/build/api/use-build-resume-target";
import { useBuildToc } from "@/features/build/api/use-build-toc";
import { BuildGuideVersionSelect } from "@/features/build/components/build-guide-version-select";
import { useBuildSetup } from "@/features/build/api/use-build-setup";
import { buildGuideVersion } from "@/features/build/lib/build-guide-versions";
import type { BuildHeroProps } from "@/lib/interfaces/build";
import { IconCube, IconExternalLink } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function BuildHero({ onPrintInstructions }: BuildHeroProps) {
  const { t } = useTranslation("build");
  const { t: tCommon } = useTranslation("common");
  const entries = useBuildToc();
  const resume = useBuildResumeTarget();
  const { guideVersion } = useBuildSetup();
  const version = buildGuideVersion(guideVersion);

  return (
    <GuideHero title={t("hero.title")}>
      <div className="mt-6 flex flex-wrap gap-1.5">
        <Button
          size="marketing-lg"
          className="max-w-full max-md:leading-tight max-md:whitespace-normal"
          nativeButton={false}
          render={
            <a
              href={version.printFilesUrl}
              target="_blank"
              rel="noopener noreferrer"
            />
          }
        >
          <IconCube />
          {t("hero.printFiles")}
          <IconExternalLink />
          <span className="sr-only">{tCommon("publicNav.opensInNewTab")}</span>
        </Button>
        <GuidePrintButton
          label={t("print.button")}
          onPrint={onPrintInstructions}
          size="marketing-lg"
          variant="secondary"
        />
      </div>
      <BuildGuideVersionSelect />
      <GuideTableOfContents entries={entries} resume={resume} />
    </GuideHero>
  );
}
