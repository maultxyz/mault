import type { ShortLinkClicksByCode, ShortenerCustomLink, ShortenerLink } from "@magic-vault/shared";

export interface StoredShortLink {
  code: string;
  targetPath: string;
  targetOrigin: string | null;
}

export interface ShortLinkStore {
  findLink(code: string): Promise<StoredShortLink | null>;
  recordClick(code: string): Promise<void>;
  findClicks(codes: string[]): Promise<ShortLinkClicksByCode>;
  saveLinks(links: ShortenerLink[]): Promise<void>;
  deleteLinks(codes: string[]): Promise<void>;
  listCustomLinks(): Promise<ShortenerCustomLink[]>;
  createCustomLink(code: string, targetUrl: string): Promise<ShortenerCustomLink | null>;
  updateCustomLink(code: string, targetUrl: string): Promise<ShortenerCustomLink | null>;
  deleteCustomLink(code: string): Promise<boolean>;
}

export interface ShortenerConfig {
  apiSecret: string | null;
  shortLinkTargetOrigin: string | null;
}

export interface CustomLinkRow {
  code: string;
  target_path: string;
  created_at: Date;
  updated_at: Date;
  click_count: string;
  last_clicked_at: Date | null;
}

export interface ShortLinkClicksRow {
  code: string;
  click_count: string;
  last_clicked_at: Date | null;
}
