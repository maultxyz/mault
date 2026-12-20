import type { ReactNode } from "react";

export interface ChecklistStore {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => Record<string, boolean>;
  toggle: (key: string) => void;
  check: (keys: readonly string[]) => void;
}

export interface GuideTocEntry {
  id: string;
  label: string;
  done?: number;
  total?: number;
  depth: 0 | 1;
  number?: number;
}

export interface GuideResumeTarget {
  anchorId: string;
  number: string;
  title: string;
}

export interface GuideTocListProps {
  entries: GuideTocEntry[];
  activeEntryId?: string | null;
  onNavigate?: () => void;
}

export interface GuideResumeLinkProps {
  resume: GuideResumeTarget;
  onNavigate?: () => void;
}

export interface GuideTableOfContentsProps {
  entries: GuideTocEntry[];
  resume?: GuideResumeTarget | null;
}

export interface GuideSidebarTocProps {
  entries: GuideTocEntry[];
  resume?: GuideResumeTarget | null;
}

export interface GuideStepFlowOptions {
  orderedStepKeys: readonly string[];
  checked: Record<string, boolean>;
  toggle: (key: string) => void;
  stepAnchorId: (key: string) => string;
  completionAnchorId: string;
}

export interface GuideStepFlow {
  currentStepKey: string | null;
  doneCount: number;
  completeAndAdvance: (key: string) => void;
}

export interface GuidePhoto {
  src: string;
  thumbnailSrc: string;
  width?: number;
  height?: number;
  alt: string;
}

export interface GuidePhotoGalleryProps {
  photos: GuidePhoto[];
  className?: string;
  thumbnailClassName?: string;
}

export interface GuideCompletionPanelProps {
  id: string;
  isComplete: boolean;
  title: string;
  description: ReactNode;
  actions?: ReactNode;
}

export interface GuideKeepScreenOnSwitchProps {
  className?: string;
}

export interface GuideKeepScreenOnStore {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => boolean;
  set: (isKeepingScreenOn: boolean) => void;
}

export interface GuidePageProps {
  footer: ReactNode;
  sidebar: ReactNode;
  sidebarLabel: string;
  children: ReactNode;
}

export interface PublicNavProps {
  isFullWidth?: boolean;
}

export interface GuideHeroProps {
  eyebrow: string;
  title: string;
  description?: string;
  children?: ReactNode;
}

export interface GuideSectionHeaderProps {
  id: string;
  step: string;
  eyebrow: string;
  heading: string;
  aside?: ReactNode;
  children?: ReactNode;
}

export interface GuideSetupStepProps {
  step: number;
  label: string;
  hint?: ReactNode;
  children: ReactNode;
}

export interface GuideChecklistItemProps {
  id: string;
  checked: boolean;
  onToggle: () => void;
  number?: string;
  children: ReactNode;
  description?: ReactNode;
  details?: ReactNode;
  aside?: ReactNode;
  className?: string;
  isCurrent?: boolean;
  onCompleteAndAdvance?: () => void;
}

export interface GuideProgressProps {
  label: string;
  done: number;
  total: number;
}

export interface GuideCodeBlockProps {
  code: string;
}

export interface AnchorLinkButtonProps {
  id: string;
  className?: string;
}

export interface GuidePinnedSelectionsProps {
  label: string;
  items: string[];
  changeLabel: string;
  setupAnchorId: string;
}
