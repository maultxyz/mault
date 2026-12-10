import { PRINTING_MARK_MAX_LEADER_DISTANCE_GAP } from "@magic-vault/shared";
import { cardIdOfRow, nameOfRow } from "../card-match-search";
import type { CardFaceMatch } from "../interfaces/card-match-index";

export function printingMarkContenderFaces(
  faces: CardFaceMatch[],
  regularPrintingFace: CardFaceMatch | undefined,
): CardFaceMatch[] {
  const [leader] = faces;
  if (!leader) return [];
  const leaderName = nameOfRow(leader.segment, leader.row);
  const contenders = faces.filter(
    (face) =>
      nameOfRow(face.segment, face.row) === leaderName &&
      face.distance - leader.distance <= PRINTING_MARK_MAX_LEADER_DISTANCE_GAP,
  );
  if (!regularPrintingFace) return contenders;
  const regularPrintingCardId = cardIdOfRow(
    regularPrintingFace.segment,
    regularPrintingFace.row,
  );
  const regularPrintingIsContender = contenders.some(
    (face) => cardIdOfRow(face.segment, face.row) === regularPrintingCardId,
  );
  return regularPrintingIsContender
    ? contenders
    : [...contenders, regularPrintingFace];
}
