import { GuideHero } from "@/components/guide/guide-hero";
import { GuidePage } from "@/components/guide/guide-page";
import { GuidePinnedSelections } from "@/components/guide/guide-pinned-selections";
import {
  GuideSidebarToc,
  GuideTableOfContents,
} from "@/components/guide/guide-table-of-contents";
import { useSelfHostChecklist } from "@/features/self-host/api/use-self-host-checklist";
import { useSelfHostSetup } from "@/features/self-host/api/use-self-host-setup";
import { useSelfHostStepFlow } from "@/features/self-host/api/use-self-host-step-flow";
import { useSelfHostToc } from "@/features/self-host/api/use-self-host-toc";
import { GuideCompletionPanel } from "@/components/guide/guide-completion-panel";
import { Button } from "@/components/ui/button";
import { GUIDE_PAGE_GUTTER_CLASS } from "@/lib/constants/guide";
import { GuideFooter } from "@/components/guide-footer";
import { SelfHostCommandReference } from "@/features/self-host/components/command-reference";
import { SelfHostGuideSection } from "@/features/self-host/components/guide-section";
import { SelfHostSetup } from "@/features/self-host/components/setup";
import {
  visibleSelfHostCommandGroups,
  visibleSelfHostSections,
} from "@/features/self-host/lib/sections";
import { usePageMeta } from "@/hooks/use-page-meta";
import {
  SELF_HOST_BOARD_HOSTS,
  SELF_HOST_COMMANDS_ANCHOR,
  SELF_HOST_COMPLETION_ANCHOR,
  SELF_HOST_PATH,
  SELF_HOST_SETUP_ANCHOR,
} from "@/lib/constants/self-host";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

export default function SelfHostPage() {
  const { t } = useTranslation("selfhost");
  const { t: tCommon } = useTranslation("common");
  const { checked, toggle } = useSelfHostChecklist();
  const { host, auth, sorter, board } = useSelfHostSetup();
  const sections = useMemo(
    () => visibleSelfHostSections({ host, auth, sorter, board }),
    [host, auth, sorter, board],
  );
  const isBoardHost = SELF_HOST_BOARD_HOSTS.includes(host);
  const commandGroups = useMemo(
    () => visibleSelfHostCommandGroups({ host, auth, sorter, board }),
    [host, auth, sorter, board],
  );
  const toc = useSelfHostToc(sections, checked, commandGroups.length > 0);
  const { stepNumbers, currentStepKey, completeAndAdvance, resume, isComplete } =
    useSelfHostStepFlow(sections, checked, toggle);
  const selectionItems = [
    t(`setup.host.${host}.title`),
    ...(isBoardHost ? [t(`setup.sorter.${sorter}.title`)] : []),
    ...(isBoardHost && sorter === "gpio" ? [t(`setup.board.${board}.title`)] : []),
    ...(host !== "linked" ? [t(`setup.auth.${auth}.title`)] : []),
  ];
  usePageMeta({
    title: t("meta.title"),
    description: t("meta.description"),
    path: SELF_HOST_PATH,
  });

  return (
    <GuidePage
      footer={<GuideFooter showOpenSourceLink />}
      sidebar={<GuideSidebarToc entries={toc} resume={resume} />}
      sidebarLabel={tCommon("guide.contents")}
    >
      <GuidePinnedSelections
        label={t("setup.label")}
        items={selectionItems}
        changeLabel={t("setup.change")}
        setupAnchorId={SELF_HOST_SETUP_ANCHOR}
      />
      <GuideHero
        eyebrow={t("hero.eyebrow")}
        title={t("hero.title")}
        description={t("hero.description")}
      >
        <GuideTableOfContents entries={toc} resume={resume} />
      </GuideHero>
      <SelfHostSetup />
      {sections.map((section, index) => (
        <SelfHostGuideSection
          key={section.key}
          section={section}
          step={String(index + 2).padStart(2, "0")}
          checked={checked}
          toggle={toggle}
          stepNumbers={stepNumbers}
          currentStepKey={currentStepKey}
          onCompleteAndAdvance={completeAndAdvance}
        />
      ))}
      <div className={GUIDE_PAGE_GUTTER_CLASS}>
        <GuideCompletionPanel
          id={SELF_HOST_COMPLETION_ANCHOR}
          isComplete={isComplete}
          title={t("complete.title")}
          description={t("complete.description")}
          actions={
            commandGroups.length > 0 && (
              <Button
                variant="outline"
                nativeButton={false}
                render={<a href={`#${SELF_HOST_COMMANDS_ANCHOR}`} />}
              >
                {t("complete.commands")}
              </Button>
            )
          }
        />
      </div>
      {commandGroups.length > 0 && (
        <SelfHostCommandReference
          groups={commandGroups}
          copyKey={isBoardHost ? "board" : "cli"}
          step={String(sections.length + 2).padStart(2, "0")}
        />
      )}
    </GuidePage>
  );
}
