import { GuideSectionHeader } from "@/components/guide/guide-section-header";
import { GuideSetupStep } from "@/components/guide/guide-setup-step";
import { OptionCard } from "@/components/option-card";
import { useSelfHostSetup } from "@/features/self-host/api/use-self-host-setup";
import {
  SELF_HOST_AUTH_OPTIONS,
  SELF_HOST_BOARD_HOSTS,
  SELF_HOST_BOARD_OPTIONS,
  SELF_HOST_SORTER_OPTIONS,
  SELF_HOST_HOST_OPTIONS,
  SELF_HOST_RECOMMENDED_AUTH,
  SELF_HOST_RECOMMENDED_HOST,
  SELF_HOST_SETUP_ANCHOR,
} from "@/lib/constants/self-host";
import { useTranslation } from "react-i18next";
import { GUIDE_SECTION_CLASS } from "@/lib/constants/guide";

export function SelfHostSetup() {
  const { t } = useTranslation("selfhost");
  const { host, auth, sorter, board, updateSetup } = useSelfHostSetup();
  const isBoardHost = SELF_HOST_BOARD_HOSTS.includes(host);

  return (
    <section
      id={SELF_HOST_SETUP_ANCHOR}
      className={GUIDE_SECTION_CLASS}
    >
      <GuideSectionHeader
        id={SELF_HOST_SETUP_ANCHOR}
        step="01"
        eyebrow={t("setup.label")}
        heading={t("setup.title")}
      >
        <p className="text-sm/relaxed text-foreground/70">
          {t("setup.description")}
        </p>
      </GuideSectionHeader>

      <div className="mt-6 flex flex-col">
        <GuideSetupStep step={1} label={t("setup.host.label")}>
          <div
            role="radiogroup"
            aria-label={t("setup.host.label")}
            className="grid gap-2 sm:grid-cols-2"
          >
            {SELF_HOST_HOST_OPTIONS.map((option) => (
              <OptionCard
                key={option.value}
                icon={option.icon}
                title={t(`setup.host.${option.value}.title`)}
                description={t(`setup.host.${option.value}.description`)}
                badge={
                  option.value === SELF_HOST_RECOMMENDED_HOST
                    ? t("setup.recommended")
                    : undefined
                }
                selected={host === option.value}
                onSelect={() => updateSetup({ host: option.value })}
              />
            ))}
          </div>
        </GuideSetupStep>
        {isBoardHost && (
          <GuideSetupStep step={2} label={t("setup.sorter.label")}>
            <div
              role="radiogroup"
              aria-label={t("setup.sorter.label")}
              className="grid gap-2 sm:grid-cols-2"
            >
              {SELF_HOST_SORTER_OPTIONS.map((option) => (
                <OptionCard
                  key={option.value}
                  icon={option.icon}
                  title={t(`setup.sorter.${option.value}.title`)}
                  description={t(`setup.sorter.${option.value}.description`)}
                  selected={sorter === option.value}
                  onSelect={() => updateSetup({ sorter: option.value })}
                />
              ))}
            </div>
          </GuideSetupStep>
        )}
        {isBoardHost && sorter === "gpio" && (
          <GuideSetupStep step={3} label={t("setup.board.label")}>
            <div
              role="radiogroup"
              aria-label={t("setup.board.label")}
              className="grid gap-2 sm:grid-cols-2"
            >
              {SELF_HOST_BOARD_OPTIONS.map((option) => (
                <OptionCard
                  key={option.value}
                  icon={option.icon}
                  title={t(`setup.board.${option.value}.title`)}
                  description={t(`setup.board.${option.value}.description`)}
                  selected={board === option.value}
                  onSelect={() => updateSetup({ board: option.value })}
                />
              ))}
            </div>
          </GuideSetupStep>
        )}
        {host !== "linked" && (
          <GuideSetupStep
            step={host === "pi" ? (sorter === "gpio" ? 4 : 3) : 2}
            label={t("setup.auth.label")}
          >
            <div
              role="radiogroup"
              aria-label={t("setup.auth.label")}
              className="grid gap-2 sm:grid-cols-2"
            >
              {SELF_HOST_AUTH_OPTIONS.map((option) => (
                <OptionCard
                  key={option.value}
                  icon={option.icon}
                  title={t(`setup.auth.${option.value}.title`)}
                  description={t(`setup.auth.${option.value}.description`)}
                  badge={
                    option.value === SELF_HOST_RECOMMENDED_AUTH
                      ? t("setup.recommended")
                      : undefined
                  }
                  disabled={host === "pi" && option.value === "neon"}
                  selected={auth === option.value}
                  onSelect={() => updateSetup({ auth: option.value })}
                />
              ))}
            </div>
            {host === "pi" && (
              <p className="mt-3 text-sm/relaxed text-foreground/70">
                {t("setup.auth.piNote")}
              </p>
            )}
          </GuideSetupStep>
        )}
      </div>
    </section>
  );
}
