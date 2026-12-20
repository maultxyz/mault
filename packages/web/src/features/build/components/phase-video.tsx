import { Button } from "@/components/ui/button";
import {
  formatVideoTimestamp,
  getYouTubeVideoId,
} from "@/features/build/lib/build-phases";
import type { PhaseVideoProps } from "@/lib/interfaces/build";
import { cn } from "@/lib/utils";
import { IconPlayerPlay } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function PhaseVideo({
  id,
  video,
  activeChapterKey,
  isAutoplaying,
  onSelectChapter,
  className,
  actions,
}: PhaseVideoProps) {
  const { t } = useTranslation("build");
  const videoId = getYouTubeVideoId(video.url);
  if (!videoId) return null;

  const activeChapter =
    video.chapters.find((chapter) => chapter.key === activeChapterKey) ??
    video.chapters[0];
  const params = new URLSearchParams({
    start: String(activeChapter?.startSeconds ?? 0),
  });
  if (isAutoplaying) params.set("autoplay", "1");

  return (
    <div id={id} className={cn("flex scroll-mt-28 flex-col gap-2", className)}>
      <div className="aspect-video w-full overflow-hidden rounded-lg border bg-black">
        <iframe
          key={`${activeChapter?.key}-${isAutoplaying}`}
          src={`https://www.youtube-nocookie.com/embed/${videoId}?${params}`}
          title={t("assembly.videoTitle")}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          credentialless=""
          allowFullScreen
          loading="lazy"
          className="size-full"
        />
      </div>
      {(video.chapters.length > 1 || actions) && (
        <div className="flex flex-wrap gap-1.5">
          {video.chapters.length > 1 &&
            video.chapters.map((chapter) => (
            <Button
              key={chapter.key}
              type="button"
              variant={
                chapter.key === activeChapter?.key
                  ? "outline-selected"
                  : "outline"
              }
              size="marketing"
              aria-pressed={chapter.key === activeChapter?.key}
              onClick={() => onSelectChapter(chapter)}
            >
              <IconPlayerPlay />
              <span>{t(`assembly.videoChapters.${chapter.key}`)}</span>
              <span className="font-mono text-foreground/70">
                {formatVideoTimestamp(chapter.startSeconds)}
              </span>
            </Button>
          ))}
          {actions}
        </div>
      )}
    </div>
  );
}
