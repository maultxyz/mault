import { GuidePrintCheckbox } from "@/components/guide/guide-print-checkbox";
import { useBuildChecklist } from "@/features/build/api/use-build-checklist";
import { useBuildPhases } from "@/features/build/api/use-build-phases";
import { useBuildSelectionItems } from "@/features/build/api/use-build-selection-items";
import { useBuildSetup } from "@/features/build/api/use-build-setup";
import { usePartsChecklist } from "@/features/build/api/use-parts-checklist";
import { visibleBomGroups } from "@/features/build/lib/bom-parts";
import { formatVideoTimestamp } from "@/features/build/lib/build-phases";
import { buildStepNumbers } from "@/features/build/lib/build-step-numbers";
import { buildStepPhotos } from "@/features/build/lib/build-step-photos";
import { buildGuideVersion } from "@/features/build/lib/build-guide-versions";
import { DISCORD_URL } from "@/lib/constants/links";
import type { BuildPrintStepProps } from "@/lib/interfaces/build";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

function BuildPrintStep({ step, number, isChecked }: BuildPrintStepProps) {
  const { t } = useTranslation("build");
  const photos = buildStepPhotos(step.images ?? [], t);
  const reference =
    step.printReference === undefined ? step.reference : step.printReference;

  return (
    <li className="flex flex-col gap-2 border-b py-3 last:border-b-0">
      <div className="flex gap-2.5 break-inside-avoid">
        <GuidePrintCheckbox isChecked={isChecked} />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <p className="font-semibold">
            <span className="mr-2 font-mono tabular-nums">{number}</span>
            {step.title}
            {step.optional && (
              <span className="ml-2 font-normal text-foreground/70">
                ({t("optionalBadge")})
              </span>
            )}
            {isChecked && (
              <span className="ml-2 font-normal text-foreground/70">
                {t("print.done")}
              </span>
            )}
          </p>
          <div>{step.text}</div>
          {step.download && (
            <p>
              <span className="font-medium">{t("print.files")}</span>{" "}
              <span className="break-all">{step.download.href}</span>
            </p>
          )}
          {step.needs && (
            <p>
              <span className="font-medium">{t("assembly.needsLabel")}</span>{" "}
              {step.needs}
            </p>
          )}
          {step.note && <p className="text-foreground/70">{step.note}</p>}
          {step.alert && (
            <div className="rounded-sm border-2 border-foreground px-2.5 py-1.5">
              <span className="font-semibold">{t("print.important")}</span>{" "}
              {step.alert}
            </div>
          )}
        </div>
      </div>
      {photos.length > 0 && (
        <div className="flex flex-wrap gap-2 pl-6.5 break-inside-avoid">
          {photos.map((photo) => (
            <img
              key={photo.src}
              src={photo.thumbnailSrc}
              alt={photo.alt}
              loading="eager"
              className="h-28 w-auto rounded-sm border"
            />
          ))}
        </div>
      )}
      {reference && <div className="pl-6.5">{reference}</div>}
    </li>
  );
}

export function BuildPrintDocument() {
  const { t, i18n } = useTranslation("build");
  const phases = useBuildPhases();
  const { checked } = useBuildChecklist();
  const { checked: checkedParts } = usePartsChecklist();
  const { moduleCount, boardType, mountType, usesAllInOneBoard, guideVersion } = useBuildSetup();
  const selectionItems = useBuildSelectionItems();
  const stepNumbers = useMemo(() => buildStepNumbers(phases), [phases]);
  const bomGroups = useMemo(
    () => visibleBomGroups(boardType, mountType, usesAllInOneBoard),
    [boardType, mountType, usesAllInOneBoard],
  );
  const guideUrl = `${window.location.origin}${window.location.pathname}${window.location.search}`;
  const websiteUrl = window.location.origin;
  const printedDate = new Intl.DateTimeFormat(i18n.language, {
    dateStyle: "long",
  }).format(new Date());

  return (
    <article className="mx-auto max-w-3xl bg-white p-2 text-sm/relaxed text-foreground [print-color-adjust:exact]">
      <header className="flex flex-col gap-1.5 border-b-2 border-foreground pb-4">
        <p className="font-heading font-medium text-foreground/70">
          {t("print.eyebrow")}
        </p>
        <h1 className="font-heading text-2xl font-semibold">{t("hero.title")}</h1>
        <p>
          {t("hero.filesVersion", {
            version: buildGuideVersion(guideVersion).label,
          })}
        </p>
        <p>
          <span className="font-medium">{t("print.setup")}</span>{" "}
          {selectionItems.join(", ")}
        </p>
        <p>
          <span className="font-medium">{t("print.onlineGuide")}</span>{" "}
          <span className="break-all">{guideUrl}</span>
        </p>
        <p className="text-foreground/70">{t("print.howToUse")}</p>
      </header>

      <section className="mt-6">
        <h2 className="font-heading text-lg font-semibold">{t("bom.heading")}</h2>
        {bomGroups.map((group) => (
          <div key={group.key} className="mt-3 break-inside-avoid">
            <h3 className="font-heading text-base font-semibold">
              {t(`bom.groups.${group.key}.title`)}
            </h3>
            <table className="mt-1 w-full border-collapse">
              <thead>
                <tr className="border-b text-left">
                  <th className="w-6 py-1" aria-label={t("print.doneColumn")} />
                  <th className="py-1 pr-3 font-medium">{t("bom.table.qty")}</th>
                  <th className="py-1 pr-3 font-medium">{t("bom.table.part")}</th>
                  <th className="py-1 font-medium">{t("bom.table.notes")}</th>
                </tr>
              </thead>
              <tbody>
                {group.rows.map((row) => (
                  <tr key={row.key} className="border-b align-top">
                    <td className="py-1.5">
                      <GuidePrintCheckbox isChecked={!!checkedParts[row.key]} />
                    </td>
                    <td className="py-1.5 pr-3 font-mono tabular-nums">
                      {row.qty(moduleCount)}
                    </td>
                    <td className="py-1.5 pr-3 font-medium">
                      {row.part(t, boardType)}
                      {row.optional && (
                        <span className="ml-1.5 font-normal text-foreground/70">
                          ({t("optionalBadge")})
                        </span>
                      )}
                    </td>
                    <td className="py-1.5 text-foreground/70">
                      {row.notes(t, moduleCount, boardType)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </section>

      {phases.map((phase, index) => {
        const intro = phase.printIntro === undefined ? phase.intro : phase.printIntro;
        return (
          <section key={phase.key} className="mt-8 break-before-page">
            <h2 className="font-heading text-lg font-semibold">
              {index + 1}. {phase.title}
            </h2>
            {phase.video && (
              <p className="mt-1">
                <span className="font-medium">{t("print.video")}</span>{" "}
                <span className="break-all">{phase.video.url}</span>
                {phase.video.chapters.length > 1 && (
                  <span className="text-foreground/70">
                    {" "}
                    (
                    {phase.video.chapters
                      .map(
                        (chapter) =>
                          `${t(`assembly.videoChapters.${chapter.key}`)} ${formatVideoTimestamp(chapter.startSeconds)}`,
                      )
                      .join(", ")}
                    )
                  </span>
                )}
              </p>
            )}
            {intro && <div className="mt-3">{intro}</div>}
            <ol className="mt-2">
              {phase.steps.map((step) => (
                <BuildPrintStep
                  key={step.key}
                  step={step}
                  number={stepNumbers[step.key]}
                  isChecked={!!checked[step.key]}
                />
              ))}
            </ol>
          </section>
        );
      })}

      <footer className="mt-8 flex flex-col gap-1 border-t-2 border-foreground pt-4 break-inside-avoid">
        <p>
          <span className="font-medium">{t("print.footer.website")}</span>{" "}
          <span className="break-all">{websiteUrl}</span>
        </p>
        <p>
          <span className="font-medium">{t("print.footer.help")}</span>{" "}
          <span className="break-all">{DISCORD_URL}</span>
        </p>
        <p className="text-foreground/70">
          {t("print.footer.printed", { date: printedDate })}
        </p>
      </footer>
    </article>
  );
}
