import {
  selfHostChecklistSteps,
  selfHostStepKey,
} from "@/features/self-host/lib/sections";
import {
  SELF_HOST_COMMANDS_ANCHOR,
  SELF_HOST_SETUP_ANCHOR,
} from "@/lib/constants/self-host";
import type { GuideTocEntry } from "@/lib/interfaces/guide";
import type { SelfHostSection } from "@/lib/interfaces/self-host";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

export function useSelfHostToc(
  sections: SelfHostSection[],
  checked: Record<string, boolean>,
  showsCommandReference: boolean,
): GuideTocEntry[] {
  const { t } = useTranslation("selfhost");

  return useMemo<GuideTocEntry[]>(
    () => [
      {
        id: SELF_HOST_SETUP_ANCHOR,
        label: t("setup.label"),
        depth: 0,
        number: 1,
      },
      ...sections.map((section, i): GuideTocEntry => ({
        id: section.key,
        label: t(`sections.${section.key}.label`),
        done: selfHostChecklistSteps(section).filter(
          (s) => checked[selfHostStepKey(section.key, s.key)],
        ).length,
        total: selfHostChecklistSteps(section).length,
        depth: 0,
        number: i + 2,
      })),
      ...(showsCommandReference
        ? [
            {
              id: SELF_HOST_COMMANDS_ANCHOR,
              label: t("commands.label"),
              depth: 0 as const,
              number: sections.length + 2,
            },
          ]
        : []),
    ],
    [t, sections, checked, showsCommandReference],
  );
}
