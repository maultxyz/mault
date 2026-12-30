import { Callout } from "@/components/callout";
import { useBuildSetup } from "@/features/build/api/use-build-setup";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { usePartsChecklist } from "@/features/build/api/use-parts-checklist";
import { BomGroupTable } from "@/features/build/components/bom-group-table";
import { GuideProgress } from "@/components/guide/guide-progress";
import { GuideSectionHeader } from "@/components/guide/guide-section-header";
import { BOM_ANCHOR_PREFIX, POWER_SUPPLY_BUY_URL } from "@/lib/constants/build";
import { useLocation } from "react-router-dom";
import { visibleBomGroups } from "@/features/build/lib/bom-parts";
import { Button } from "@/components/ui/button";
import { IconExternalLink, IconPackage, IconPlug, IconRefresh } from "@tabler/icons-react";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  GUIDE_SECTION_CLASS,
  GUIDE_SECTION_DESCRIPTION_CLASS,
} from "@/lib/constants/guide";

export function BuildBom() {
  const { t } = useTranslation("build");
  const { moduleCount, boardType, mountType, usingKit, usesAllInOneBoard } = useBuildSetup();
  const { checked, toggle } = usePartsChecklist();
  const [openSections, setOpenSections] = useState<string[]>(["parts"]);

  useEffect(() => {
    setOpenSections(usingKit ? [] : ["parts"]);
  }, [usingKit]);

  const { hash } = useLocation();
  useEffect(() => {
    if (!hash.startsWith(`#${BOM_ANCHOR_PREFIX}`)) return;
    setOpenSections((prev) =>
      prev.includes("parts") ? prev : [...prev, "parts"],
    );
  }, [hash]);

  const groups = useMemo(
    () => visibleBomGroups(boardType, mountType, usesAllInOneBoard),
    [boardType, mountType, usesAllInOneBoard],
  );
  const allRows = useMemo(() => groups.flatMap((g) => g.rows), [groups]);
  const doneCount = allRows.filter((r) => checked[r.key]).length;

  const channelsUsed = moduleCount * 3 + 1;

  return (
    <section id="parts" className={GUIDE_SECTION_CLASS}>
      <GuideSectionHeader
        id="parts"
        step={2}
        heading={t("bom.heading")}
      >
        <p className={GUIDE_SECTION_DESCRIPTION_CLASS}>
          {t(usesAllInOneBoard ? "allInOne.bom.description" : "bom.description", {
            modules: moduleCount,
            irSensors: moduleCount + 1,
            channelsUsed,
            channelsFree: 16 - channelsUsed,
          })}
        </p>
      </GuideSectionHeader>

      <div className="mt-4">
        <GuideProgress
          label={t("bom.progress.partsCount", {
            done: doneCount,
            total: allRows.length,
          })}
          done={doneCount}
          total={allRows.length}
        />
      </div>

      {usingKit && (
        <div className="mt-4 flex max-w-2xl flex-wrap items-center gap-x-3 gap-y-2">
          <p className="text-sm/relaxed text-foreground/70">
            {t("bom.kitPowerSupply.text")}
          </p>
          <Button
            variant="outline"
            size="marketing"
            nativeButton={false}
            render={
              <a
                href={POWER_SUPPLY_BUY_URL}
                target="_blank"
                rel="noopener noreferrer"
              />
            }
          >
            <IconPlug />
            {t("bom.kitPowerSupply.link")}
            <IconExternalLink />
            <span className="sr-only">
              {t("publicNav.opensInNewTab", { ns: "common" })}
            </span>
          </Button>
        </div>
      )}

      <Callout
        variant="neutral"
        icon={IconRefresh}
        className="mt-4 max-w-2xl px-3 py-2 text-sm/relaxed"
      >
        {t("bom.servoWear")}
      </Callout>

      {usingKit && !openSections.includes("parts") && (
        <Callout
          variant="neutral"
          icon={IconPackage}
          className="mt-4 max-w-2xl px-3 py-2 text-sm/relaxed"
        >
          {t("bom.kitCollapsedNote")}
        </Callout>
      )}

      <Accordion
        multiple
        value={openSections}
        onValueChange={setOpenSections}
        className="mt-4"
      >
        <AccordionItem value="parts" className="border-b-0">
          <AccordionTrigger className="font-heading text-base font-semibold text-foreground">
            {t("bom.partsListLabel")}
          </AccordionTrigger>
          <AccordionContent className="pb-0">
            <div className="flex flex-col gap-5">
              {groups.map((group) => (
                <BomGroupTable
                  key={group.key}
                  group={group}
                  moduleCount={moduleCount}
                  boardType={boardType}
                  checked={checked}
                  toggle={toggle}
                />
              ))}
              <p className={GUIDE_SECTION_DESCRIPTION_CLASS}>
                {t("bom.affiliateDisclaimer")}
              </p>
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </section>
  );
}
