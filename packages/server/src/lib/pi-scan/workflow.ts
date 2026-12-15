import { measurePiScan } from "./timing";
import { runScanWorkflow } from "@magic-vault/shared";
import type {
  PiScanIdentification,
  PiScanLive,
  PiScanWorkflowPorts,
} from "../interfaces/pi-scan";

async function refinePiScanFoil(
  ports: PiScanWorkflowPorts,
  outcome: PiScanIdentification,
) {
  const lighting = await ports.checkLighting(outcome);
  if (lighting?.check) outcome.matched.foilLighting = lighting.check;
  if (lighting?.detection) outcome.matched.foilDetection = lighting.detection;
  const detection = await ports.nudge(outcome);
  if (detection) outcome.matched.foilDetection = detection;
}

export function runPiScanCardWorkflow(
  session: PiScanLive,
  ports: PiScanWorkflowPorts,
) {
  return runScanWorkflow<Buffer, PiScanIdentification>({
    controlStage: "during-identify",
    capture: ports.capture,
    readControl: (frame) => measurePiScan("readControl", () => ports.readControl(frame)),
    applyControl: ports.applyControl,
    identify: ports.identify,
    routeEarly: ports.routeEarly,
    card: (outcome) => outcome.card,
    isRemoval: () => session.removalEnabled,
    remove: ports.removal,
    isDuplicate: (card) =>
      !session.allowDuplicates && session.lastCardId === card.id,
    duplicate: async (outcome) => {
      ports.holdDuplicate();
      if (await ports.checkpoint()) {
        await refinePiScanFoil(ports, outcome);
        if (await ports.checkpoint()) await ports.matched(outcome);
      }
    },
    refineFoil: async (outcome) => {
      if (outcome.card) await refinePiScanFoil(ports, outcome);
      return outcome;
    },
    ...(session.context?.secondAttempt && {
      secondAttempt: {
        ...session.context.secondAttempt,
        isAmbiguous: (outcome) => outcome.matched.lowConfidenceFromOcr,
        hold: ports.holdForSecondAttempt,
      },
    }),
    matched: ports.matched,
    unmatched: ports.unmatched,
    checkpoint: ports.checkpoint,
  });
}
