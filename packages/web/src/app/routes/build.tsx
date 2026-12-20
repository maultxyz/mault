import { GuidePage } from "@/components/guide/guide-page";
import { GuidePrintButton } from "@/components/guide/guide-print-button";
import { LabelPrintRoot } from "@/components/label-print-root";
import { BuildPrintDocument } from "@/features/build/components/build-print-document";
import { usePrintDocument } from "@/hooks/use-print-document";
import { GuidePinnedSelections } from "@/components/guide/guide-pinned-selections";
import { GuideSidebarToc } from "@/components/guide/guide-table-of-contents";
import { useBuildResumeTarget } from "@/features/build/api/use-build-resume-target";
import { useBuildToc } from "@/features/build/api/use-build-toc";
import { useBuildSelectionItems } from "@/features/build/api/use-build-selection-items";
import { BuildAssembly } from "@/features/build/components/assembly";
import { BuildBom } from "@/features/build/components/bom";
import { GuideFooter } from "@/components/guide-footer";
import { BuildHero } from "@/features/build/components/hero";
import { BuildSetup } from "@/features/build/components/setup";
import { usePageMeta } from "@/hooks/use-page-meta";
import { BUILD_SETUP_ANCHOR } from "@/lib/constants/build";
import {
  GUIDE_PRINT_PAGE_NUMBER_TOKEN,
  GUIDE_PRINT_PAGE_TOTAL_TOKEN,
} from "@/lib/constants/guide";
import { MARKETING_PAGE_PATHS } from "@/lib/constants/marketing-pages";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

export default function BuildGuidePage() {
  const { t } = useTranslation("build");
  const { t: tCommon } = useTranslation("common");
  const tocEntries = useBuildToc();
  const resume = useBuildResumeTarget();
  const selectionItems = useBuildSelectionItems();
  const printOptions = useMemo(
    () => ({
      title: t("print.documentTitle"),
      footer: {
        text: `${t("print.documentTitle")} · ${window.location.host}${MARKETING_PAGE_PATHS.build}`,
        pageNumberLabel: t("print.pageNumber", {
          page: GUIDE_PRINT_PAGE_NUMBER_TOKEN,
          pages: GUIDE_PRINT_PAGE_TOTAL_TOKEN,
        }),
      },
    }),
    [t],
  );
  const { isPrinting, print } = usePrintDocument(printOptions);
  usePageMeta({
    title: t("meta.title"),
    description: t("meta.description"),
    path: "/build",
  });

  return (
    <GuidePage
      footer={<GuideFooter showOpenSourceLink showSignInLink />}
      sidebar={
        <GuideSidebarToc
          entries={tocEntries}
          resume={resume}
          actions={
            <GuidePrintButton
              label={t("print.button")}
              onPrint={print}
              className="w-full"
            />
          }
        />
      }
      sidebarLabel={tCommon("guide.contents")}
    >
      <GuidePinnedSelections
        label={t("setup.summary.label")}
        items={selectionItems}
        changeLabel={t("setup.summary.change")}
        setupAnchorId={BUILD_SETUP_ANCHOR}
      />
      <BuildHero onPrintInstructions={print} />
      <BuildSetup />
      <BuildBom />
      <BuildAssembly />
      {isPrinting && (
        <LabelPrintRoot>
          <BuildPrintDocument />
        </LabelPrintRoot>
      )}
    </GuidePage>
  );
}
