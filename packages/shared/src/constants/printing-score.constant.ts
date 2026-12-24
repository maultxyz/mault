export const PRINTING_MATCH_SCORE_ANCHORS: readonly {
  distanceShareOfThreshold: number;
  score: number;
}[] = [
  { distanceShareOfThreshold: 0, score: 100 },
  { distanceShareOfThreshold: 0.25, score: 100 },
  { distanceShareOfThreshold: 0.575, score: 75 },
  { distanceShareOfThreshold: 0.75, score: 50 },
  { distanceShareOfThreshold: 1, score: 0 },
];
