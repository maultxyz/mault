import { BUILD_STEP_VIDEO_CHAPTERS } from "@/lib/constants/build";
import type { BuildPhase, BuildVideoChapter } from "@/lib/interfaces/build";

export function phaseVideoChapterForStep(
  phase: BuildPhase,
  stepKey: string,
): BuildVideoChapter | undefined {
  const chapterKey = BUILD_STEP_VIDEO_CHAPTERS[stepKey];
  return phase.video?.chapters.find((chapter) => chapter.key === chapterKey);
}
