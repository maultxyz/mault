import { useBuildSetup } from "@/features/build/api/use-build-setup";
import { Button } from "@/components/ui/button";
import { OptionCard } from "@/components/option-card";
import { GuideSectionHeader } from "@/components/guide/guide-section-header";
import { GuideSetupStep } from "@/components/guide/guide-setup-step";
import {
  BOARD_ICONS,
  BOARD_INFO,
  BOARD_TYPES,
  BUILD_SETUP_ANCHOR,
  DEFAULT_ESP32_MOUNT_TYPE,
  ESP32_MOUNT_ICONS,
  ESP32_MOUNT_TYPES,
  FEEDER_TYPE_ICONS,
  FEEDER_TYPES,
  KIT_BOARD_TYPE,
  KIT_MODULE_COUNT,
  KIT_TYPE_ICONS,
  KIT_TYPES,
  MAX_MODULES,
  MIN_MODULES,
  RECOMMENDED_BOARD_TYPE,
  RECOMMENDED_ESP32_MOUNT_TYPE,
} from "@/lib/constants/build";
import { SHOP_URL } from "@/lib/constants/links";
import {
  IconLock,
  IconMinus,
  IconPackage,
  IconPlus,
  IconShoppingCart,
  IconTool,
} from "@tabler/icons-react";
import { Trans, useTranslation } from "react-i18next";
import {
  GUIDE_SECTION_CLASS,
  GUIDE_SECTION_DESCRIPTION_CLASS,
} from "@/lib/constants/guide";

export function BuildSetup() {
  const { t } = useTranslation("build");
  const {
    moduleCount,
    boardType,
    mountType,
    usingKit,
    kitType,
    usesAllInOneBoard,
    feederType,
    updateSetup,
  } = useBuildSetup();
  const isEsp32 = boardType === "esp32";

  const chooseKit = () => {
    updateSetup({
      moduleCount: KIT_MODULE_COUNT,
      boardType: KIT_BOARD_TYPE,
      mountType: DEFAULT_ESP32_MOUNT_TYPE,
      usingKit: true,
    });
  };

  const catchAllBin = moduleCount * 2 + 1;
  const moduleBins = Array.from({ length: moduleCount }, (_, i) => [
    i * 2 + 2,
    i * 2 + 1,
  ]);

  return (
    <section
      id={BUILD_SETUP_ANCHOR}
      className={GUIDE_SECTION_CLASS}
    >
      <GuideSectionHeader
        id={BUILD_SETUP_ANCHOR}
        step={1}
        heading={t("setup.heading")}
      >
        <p className={GUIDE_SECTION_DESCRIPTION_CLASS}>
          {t("setup.description")}
        </p>
      </GuideSectionHeader>

      <div className="mt-6 flex max-w-2xl items-start gap-2 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-sm/relaxed text-primary">
        <IconShoppingCart className="mt-0.5 size-4 shrink-0" />
        <span>
          <Trans
            t={t}
            i18nKey="setup.shopNote"
            components={[
              <a
                key="0"
                href={SHOP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium underline underline-offset-2 hover:opacity-80"
              />,
            ]}
          />
        </span>
      </div>

      <div className="mt-6 flex flex-col">
        <GuideSetupStep label={t("setup.source.label")}>
          <div
            role="radiogroup"
            aria-label={t("setup.source.label")}
            className="grid gap-2 sm:grid-cols-2"
          >
            <OptionCard
              icon={IconPackage}
              title={t("setup.source.kit.title")}
              description={t("setup.source.kit.description")}
              badge={t("setup.recommended")}
              selected={usingKit}
              onSelect={chooseKit}
            />
            <OptionCard
              icon={IconTool}
              title={t("setup.source.diy.title")}
              description={t("setup.source.diy.description")}
              selected={!usingKit}
              onSelect={() => updateSetup({ usingKit: false })}
            />
          </div>
        </GuideSetupStep>

        {usingKit && (
          <GuideSetupStep label={t("setup.kitType.label")}>
            <div
              role="radiogroup"
              aria-label={t("setup.kitType.label")}
              className="grid gap-2 sm:grid-cols-2"
            >
              {KIT_TYPES.map((type) => (
                <OptionCard
                  key={type}
                  icon={KIT_TYPE_ICONS[type]}
                  title={t(`setup.kitType.${type}.title`)}
                  description={t(`setup.kitType.${type}.description`)}
                  selected={kitType === type}
                  onSelect={() =>
                    updateSetup({
                      kitType: type,
                      moduleCount: KIT_MODULE_COUNT,
                    })
                  }
                />
              ))}
            </div>
          </GuideSetupStep>
        )}

        {usingKit ? (
          <GuideSetupStep label={t("setup.board.label")}>
            <p className="flex max-w-2xl items-start gap-2 rounded-lg border bg-card px-3 py-2 text-sm/relaxed">
              <IconLock
                aria-hidden
                className="mt-0.5 size-4 shrink-0 text-foreground/70"
              />
              <span>
                <span className="font-medium">
                  {t(usesAllInOneBoard ? "setup.board.allInOneSummary" : "setup.board.kitSummary", {
                    board: BOARD_INFO[KIT_BOARD_TYPE].displayName,
                  })}
                </span>{" "}
                <span className="text-foreground/70">
                  {t("setup.board.kitLocked")}
                </span>
              </span>
            </p>
          </GuideSetupStep>
        ) : (
          <GuideSetupStep label={t("setup.board.label")}>
            <div
              role="radiogroup"
              aria-label={t("setup.board.label")}
              className="grid gap-2 sm:grid-cols-2"
            >
              {BOARD_TYPES.map((type) => (
                <OptionCard
                  key={type}
                  icon={BOARD_ICONS[type]}
                  title={BOARD_INFO[type].displayName}
                  description={t(`setup.board.${type}.description`)}
                  badge={
                    type === RECOMMENDED_BOARD_TYPE
                      ? t("setup.recommended")
                      : undefined
                  }
                  selected={boardType === type}
                  onSelect={() => updateSetup({ boardType: type })}
                />
              ))}
            </div>
          </GuideSetupStep>
        )}

        {isEsp32 && !usingKit && (
          <GuideSetupStep label={t("setup.mount.label")}>
            <div
              role="radiogroup"
              aria-label={t("setup.mount.label")}
              className="grid gap-2 sm:grid-cols-2"
            >
              {ESP32_MOUNT_TYPES.map((type) => (
                <OptionCard
                  key={type}
                  icon={ESP32_MOUNT_ICONS[type]}
                  title={t(`setup.mount.${type}.title`)}
                  description={t(`setup.mount.${type}.description`)}
                  badge={
                    type === RECOMMENDED_ESP32_MOUNT_TYPE
                      ? t("setup.recommended")
                      : undefined
                  }
                  selected={mountType === type}
                  onSelect={() => updateSetup({ mountType: type })}
                />
              ))}
            </div>
          </GuideSetupStep>
        )}

        <GuideSetupStep
          label={t("setup.modules.label")}
          hint={t("setup.modules.description", { bins: catchAllBin })}
        >
          <div className="flex flex-col gap-2.5">
            <div className="flex w-fit items-center gap-1.5 rounded-lg border bg-background p-0.5">
              <Button
                variant="ghost"
                size="icon"
                aria-label={t("setup.modules.decreaseAria")}
                disabled={moduleCount <= MIN_MODULES}
                onClick={() => updateSetup({ moduleCount: moduleCount - 1 })}
              >
                <IconMinus />
              </Button>
              <span className="w-7 text-center font-mono text-base font-semibold tabular-nums">
                {moduleCount}
              </span>
              <Button
                variant="ghost"
                size="icon"
                aria-label={t("setup.modules.increaseAria")}
                disabled={moduleCount >= MAX_MODULES}
                onClick={() => updateSetup({ moduleCount: moduleCount + 1 })}
              >
                <IconPlus />
              </Button>
            </div>

            <div className="max-w-xl overflow-hidden rounded-lg border">
              <div className="divide-y divide-border">
                {moduleBins.map((bins, i) => (
                  <div
                    key={i}
                    className="grid grid-cols-[96px_1fr_1fr] divide-x divide-border"
                  >
                    <div className="flex items-center justify-center bg-secondary/40 px-2.5 py-1.5 text-sm font-medium">
                      {t("hero.moduleLabel", { n: i + 1 })}
                    </div>
                    {bins.map((bin) => (
                      <div
                        key={bin}
                        className="flex items-center justify-center bg-primary/5 px-2.5 py-1.5 text-sm font-semibold text-primary dark:bg-primary/15 dark:text-primary-foreground"
                      >
                        {t("hero.binLabel", { n: bin })}
                      </div>
                    ))}
                  </div>
                ))}
                <div className="grid grid-cols-[96px_1fr] divide-x divide-border">
                  <div className="bg-secondary/20" />
                  <div className="flex flex-wrap items-center justify-center gap-x-2 bg-primary/5 px-2.5 py-1.5 text-sm font-semibold text-primary dark:bg-primary/15 dark:text-primary-foreground">
                    {t("hero.binLabel", { n: catchAllBin })}
                    <span className="font-sans text-sm font-normal text-primary dark:text-primary-foreground/80">
                      {t("hero.catchAllBinNote", { modules: moduleCount })}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <p className={GUIDE_SECTION_DESCRIPTION_CLASS}>
              <Trans
                t={t}
                i18nKey="hero.modulesIntro"
                components={[
                  <strong key="0" className="font-medium text-foreground" />,
                  <strong key="1" className="font-medium text-foreground" />,
                  <strong key="2" className="font-medium text-foreground" />,
                ]}
              />
            </p>
          </div>
        </GuideSetupStep>

        <GuideSetupStep
          label={t("setup.feeder.label")}
          hint={t("setup.feeder.hint")}
        >
          <div
            role="radiogroup"
            aria-label={t("setup.feeder.label")}
            className="grid gap-2 sm:grid-cols-2"
          >
            {FEEDER_TYPES.map((type) => (
              <OptionCard
                key={type}
                icon={FEEDER_TYPE_ICONS[type]}
                title={t(`setup.feeder.${type}.title`)}
                description={t(`setup.feeder.${type}.description`)}
                badge={
                  type === "autoFeeder" ? t("optionalBadge") : undefined
                }
                selected={feederType === type}
                onSelect={() => updateSetup({ feederType: type })}
              />
            ))}
          </div>
        </GuideSetupStep>
      </div>
    </section>
  );
}
