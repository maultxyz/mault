import { PROGRESS_TRACK_CLASS } from "@/lib/constants/ui";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useActiveSectionId } from "@/hooks/use-active-section-id";
import { GUIDE_ACTIVE_SECTION_OFFSET_PX } from "@/lib/constants/guide";
import { GuideKeepScreenOnSwitch } from "@/components/guide/guide-keep-screen-on-switch";
import type {
  GuideResumeLinkProps,
  GuideSidebarTocProps,
  GuideTableOfContentsProps,
  GuideTocListProps,
} from "@/lib/interfaces/guide";
import { cn } from "@/lib/utils";
import {
  IconCircleCheckFilled,
  IconListDetails,
  IconPlayerPlay,
} from "@tabler/icons-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

function GuideTocList({ entries, activeEntryId, onNavigate }: GuideTocListProps) {
  return (
    <ol className="flex flex-col">
      {entries.map((entry) => {
        const hasProgress = entry.total !== undefined && entry.total > 0;
        const complete = hasProgress && entry.done === entry.total;
        const pct = hasProgress
          ? Math.round(((entry.done ?? 0) / (entry.total ?? 1)) * 100)
          : 0;

        return (
          <li key={entry.id}>
            <a
              href={`#${entry.id}`}
              onClick={onNavigate}
              aria-current={entry.id === activeEntryId ? "location" : undefined}
              className={cn(
                "flex items-center gap-2.5 rounded-md px-2 py-1 text-sm transition-colors hover:bg-foreground/6 motion-reduce:transition-none aria-[current=location]:bg-foreground/6 aria-[current=location]:text-foreground",
                entry.depth === 0
                  ? "font-medium"
                  : "pl-10 text-foreground/70 hover:text-foreground",
              )}
            >
              {entry.number !== undefined && (
                <span className="w-6 shrink-0 font-heading text-sm font-semibold text-primary tabular-nums">
                  {String(entry.number).padStart(2, "0")}
                </span>
              )}
              <span className="min-w-0 flex-1 truncate">{entry.label}</span>
              {hasProgress && (
                <span className="flex shrink-0 items-center gap-2">
                  <span className="font-heading text-sm text-foreground/70 tabular-nums">
                    {entry.done}/{entry.total}
                  </span>
                  {complete ? (
                    <IconCircleCheckFilled className="size-4 text-success-foreground" />
                  ) : (
                    <span className={cn(PROGRESS_TRACK_CLASS, "h-1.5 w-12 sm:w-16 lg:hidden")}>
                      <span
                        className="block h-full rounded-full bg-primary"
                        style={{ width: `${pct}%` }}
                      />
                    </span>
                  )}
                </span>
              )}
            </a>
          </li>
        );
      })}
    </ol>
  );
}

function GuideResumeLink({ resume, onNavigate }: GuideResumeLinkProps) {
  const { t } = useTranslation("common");

  return (
    <a
      href={`#${resume.anchorId}`}
      onClick={onNavigate}
      className="mb-2 flex items-start gap-2 rounded-lg bg-primary/10 px-2.5 py-2 text-sm text-primary transition-colors hover:bg-primary/15 motion-reduce:transition-none dark:bg-primary/20 dark:text-primary-foreground"
    >
      <IconPlayerPlay aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span className="min-w-0">
        <span className="block font-medium">
          {t("guide.resume", { number: resume.number })}
        </span>
        <span className="block truncate text-foreground/70">{resume.title}</span>
      </span>
    </a>
  );
}

export function GuideSidebarToc({ entries, resume }: GuideSidebarTocProps) {
  const { t } = useTranslation("common");
  const entryIds = useMemo(() => entries.map((entry) => entry.id), [entries]);
  const activeEntryId = useActiveSectionId(
    entryIds,
    GUIDE_ACTIVE_SECTION_OFFSET_PX,
  );

  return (
    <>
      <p className="mb-1.5 px-2 font-heading text-sm font-medium text-foreground/70">
        {t("guide.contents")}
      </p>
      {resume && <GuideResumeLink resume={resume} />}
      <GuideTocList entries={entries} activeEntryId={activeEntryId} />
      <GuideKeepScreenOnSwitch className="mt-4 border-t pt-4" />
    </>
  );
}

export function GuideTableOfContents({
  entries,
  resume,
}: GuideTableOfContentsProps) {
  const { t } = useTranslation("common");
  const inlineRef = useRef<HTMLElement>(null);
  const [inlineVisible, setInlineVisible] = useState(true);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const el = inlineRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
      setInlineVisible(entry.isIntersecting);
      if (entry.isIntersecting) setOpen(false);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <nav
        ref={inlineRef}
        aria-label={t("guide.contents")}
        className="mt-8 max-w-2xl rounded-card bg-card p-1.5 lg:hidden"
      >
        <p className="mb-1 border-b px-2 pt-1 pb-2 font-heading text-sm font-medium text-foreground/70">
          {t("guide.contents")}
        </p>
        {resume && (
          <div className="px-0.5 pt-1.5">
            <GuideResumeLink resume={resume} />
          </div>
        )}
        <GuideTocList entries={entries} />
        <GuideKeepScreenOnSwitch className="mt-1.5 border-t pt-2.5 pb-1" />
      </nav>
      {!inlineVisible && (
        <div className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 lg:hidden">
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger
              render={
                <Button size="lg" className="shadow-popover">
                  <IconListDetails />
                  {t("guide.contents")}
                </Button>
              }
            />
            <PopoverContent
              side="top"
              align="end"
              sideOffset={8}
              className="max-h-[70vh] w-80 max-w-[calc(100vw-2rem)] gap-0 overflow-y-auto p-1.5 text-sm"
            >
              {resume && (
                <GuideResumeLink
                  resume={resume}
                  onNavigate={() => setOpen(false)}
                />
              )}
              <GuideTocList
                entries={entries}
                onNavigate={() => setOpen(false)}
              />
              <GuideKeepScreenOnSwitch className="mt-1.5 border-t pt-2.5 pb-1" />
            </PopoverContent>
          </Popover>
        </div>
      )}
    </>
  );
}
