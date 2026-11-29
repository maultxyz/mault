export interface PlayPokemonStampSearchArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PlayPokemonStampTemplate {
  width: number;
  height: number;
  gridWidth: number;
  gridHeight: number;
  values: readonly number[];
  searchAreas: readonly PlayPokemonStampSearchArea[];
  searchScales: readonly number[];
  presentMinimumScore: number;
  absentMaximumScore: number;
}

export interface PlayPokemonStampLuminanceIntegral {
  width: number;
  height: number;
  sums: Float64Array;
}

export interface PlayPokemonStampMatch {
  detected: boolean;
  cardId: string | null;
  replacedCardId: string | null;
}
