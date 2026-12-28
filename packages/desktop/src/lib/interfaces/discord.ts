export interface DiscordActivity {
  details: string;
  state?: string;
  timestamps?: { start: number };
  assets: { large_image: string; large_text: string };
  buttons: { label: string; url: string }[];
}

export interface DiscordActivityClient {
  setActivity: (activity: DiscordActivity | null) => void;
}

export interface DiscordIpcPayload {
  evt?: string | null;
  message?: string;
  data?: { message?: string } | null;
}

export interface DiscordIpcFrame {
  opcode: number;
  payload: DiscordIpcPayload;
}
