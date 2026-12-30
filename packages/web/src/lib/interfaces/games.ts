import type { FieldType, Game } from "@magic-vault/shared";

export interface SampleCard {
  name: string;
  raw: unknown;
}

export interface PickedField {
  field: string;
  label: string;
  type: FieldType;
  path: string;
}

export interface RememberedGames {
  appVersion: string;
  savedAt: number;
  games: Game[];
}

export interface GamesTransferMenuProps {
  games: Game[];
}

export interface GameEditorProps {
  game: Game | null;
}

export interface GameCardBackSectionProps {
  game: Game;
}

export interface JsonNodeProps {
  path: string;
  keyName: string;
  value: unknown;
  onPick: (field: PickedField) => void;
}

export interface SampleCardBrowserProps {
  gameKey: string;
  onPick: (field: PickedField) => void;
}

export interface GameDefaultFieldsEditorProps {
  foilTypes: string[];
}
