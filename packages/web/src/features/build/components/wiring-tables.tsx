import { isPiBoard } from "@/lib/constants/build";
import { Callout } from "@/components/callout";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useBuildSetup } from "@/features/build/api/use-build-setup";
import { AnchorLinkButton } from "@/components/guide/anchor-link-button";
import { WiringCanvas } from "@/features/build/components/wiring-canvas";
import {
  Pin,
  WireSwatch,
  WiringReference,
  WiringTable,
} from "@/features/build/components/wiring-reference";
import { useWiringDiagramModel } from "@/features/build/api/use-wiring-diagram-model";
import { wiringAnchorId } from "@/features/build/lib/anchors";
import { ALL_IN_ONE_MODULE_HEADERS } from "@/lib/constants/all-in-one-board";
import { controllerPinLabel } from "@/features/build/lib/wiring-diagram-model";
import {
  BOARD_INFO,
  BUILD_WIRING_ANCHOR,
  PCA9685_FEEDER_CHANNEL,
} from "@/lib/constants/build";
import { IconAlertTriangle, IconInfoCircle } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";

function KitSensorColorsCallout() {
  const { t } = useTranslation("build");
  const { boardType } = useBuildSetup();
  const board = BOARD_INFO[boardType];

  return (
    <Callout variant="warning" icon={IconAlertTriangle} className="px-3 py-2 text-sm/relaxed">
      {t("wiring.canvas.notes.kitSensorColors", { board: board.shortName })}
    </Callout>
  );
}

export function WiringOverview() {
  const { t } = useTranslation("build");
  const { moduleCount, boardType, usingKit, usesAllInOneBoard } =
    useBuildSetup();
  const board = BOARD_INFO[boardType];
  const diagramId = wiringAnchorId("diagram");
  const [open, setOpen] = useState<string[]>([]);
  const { hash } = useLocation();

  useEffect(() => {
    if (hash !== `#${diagramId}`) return;
    setOpen((prev) => (prev.includes("diagram") ? prev : [...prev, "diagram"]));
  }, [hash, diagramId]);

  return (
    <div
      id={BUILD_WIRING_ANCHOR}
      className="flex scroll-mt-40 flex-col gap-2 pb-3"
    >
      <p className="text-sm/relaxed text-foreground/70">
        <Trans
          t={t}
          i18nKey={
            usesAllInOneBoard
              ? "allInOne.overview"
              : isPiBoard(boardType)
                ? "pi.overview"
                : "wiring.description"
          }
          values={{ count: moduleCount + 1, board: board.shortName }}
          components={{ pin: <Pin /> }}
        />
      </p>
      <Callout
        variant="info"
        icon={IconInfoCircle}
        className="px-3 py-2 text-sm/relaxed"
      >
        {t("wiring.wireColorNote")}
      </Callout>
      <Callout
        variant="warning"
        icon={IconAlertTriangle}
        className="px-3 py-2 text-sm/relaxed"
      >
        {t("wiring.powerSupplyWarning")}
      </Callout>
      {usingKit && !usesAllInOneBoard && <KitSensorColorsCallout />}
      <Accordion multiple value={open} onValueChange={setOpen}>
        <AccordionItem
          value="diagram"
          id={diagramId}
          className="scroll-mt-40 border-b-0"
        >
          <div className="group/anchor flex items-center gap-1">
            <div className="min-w-0 flex-1">
              <AccordionTrigger className="text-sm font-semibold">
                {t("wiring.overview.fullDiagram")}
              </AccordionTrigger>
            </div>
            <AnchorLinkButton id={diagramId} />
          </div>
          <AccordionContent className="pb-0">
            <WiringCanvas />
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}

export function AllInOneServoWiringReference() {
  const { t } = useTranslation("build");
  const { moduleCount } = useBuildSetup();

  return (
    <WiringReference
      anchorKey="channel-map"
      title={t("allInOne.tables.servoTitle")}
    >
      <WiringTable
        columns={[t("allInOne.tables.colHeader"), t("allInOne.tables.colServo")]}
        rows={[
          ...Array.from({ length: moduleCount }, (_, i) => i + 1).flatMap((n) =>
            ALL_IN_ONE_MODULE_HEADERS.map(({ part, silkscreen }) => [
              <Pin key="header">{`Module ${n} · ${silkscreen}`}</Pin>,
              t("wiring.channelMap.modulePart", {
                n,
                part: t(`wiring.parts.${part}`),
              }),
            ]),
          ),
          [<Pin key="header">Feed</Pin>, t("wiring.channelMap.feeder")],
        ]}
      />
    </WiringReference>
  );
}

export function AllInOneSensorWiringReference() {
  const { t } = useTranslation("build");
  const { moduleCount } = useBuildSetup();

  return (
    <WiringReference
      anchorKey="ir-sensors"
      title={t("wiring.sections.irSensors.title")}
    >
      <WiringTable
        columns={[t("allInOne.tables.colHeader"), t("wiring.irTable.colSensor")]}
        rows={[
          ...Array.from({ length: moduleCount }, (_, i) => [
            <Pin key="header">{`IR${i + 1}`}</Pin>,
            t("wiring.irTable.moduleGate", { n: i + 1 }),
          ]),
          [<Pin key="header">IRH</Pin>, t("wiring.irTable.hopperThroat")],
        ]}
      />
    </WiringReference>
  );
}

export function I2cWiringReference() {
  const { t } = useTranslation("build");
  const { boardType } = useBuildSetup();
  const model = useWiringDiagramModel();
  const piPin = (connectionId: string) => `${t("pi.pin")} ${controllerPinLabel(model, connectionId)}`;
  const board = BOARD_INFO[boardType];
  const isEsp32 = boardType === "esp32";
  const isPi = isPiBoard(boardType);

  return (
    <WiringReference
      anchorKey="i2c"
      title={t("wiring.sections.i2c.title")}
      footnote={
        isPi
          ? t("pi.logic")
          : isEsp32
            ? t("wiring.sections.i2c.esp32Note")
            : undefined
      }
    >
      <WiringTable
        columns={[
          t("wiring.i2cTable.colPcaPin"),
          board.displayName,
          t("wiring.reference.colWire"),
        ]}
        rows={[
          [
            <Pin key="a">SDA</Pin>,
            <Pin key="b">{isPi ? piPin("sda") : board.i2cSda}</Pin>,
            <WireSwatch key="c" wire="sda" />,
          ],
          [
            <Pin key="a">SCL</Pin>,
            <Pin key="b">{isPi ? piPin("scl") : board.i2cScl}</Pin>,
            <WireSwatch key="c" wire="scl" />,
          ],
          [
            <span key="a">
              <Trans
                t={t}
                i18nKey="wiring.i2cTable.vccLogic"
                components={{ pin: <Pin /> }}
              />
            </span>,
            <Pin key="b">
              {isPi ? piPin("logic-vcc") : board.logicVoltage}
            </Pin>,
            <WireSwatch key="c" wire="vcc" />,
          ],
          [
            <Pin key="a">GND</Pin>,
            <Pin key="b">{isPi ? piPin("gnd-link") : "GND"}</Pin>,
            <WireSwatch key="c" wire="gnd" />,
          ],
        ]}
      />
    </WiringReference>
  );
}

export function ServoPowerWiringReference() {
  const { t } = useTranslation("build");
  const { boardType } = useBuildSetup();
  const board = BOARD_INFO[boardType];

  return (
    <WiringReference
      anchorKey="servo-power"
      title={t("wiring.sections.servoPower.title")}
    >
      <WiringTable
        columns={[
          t("wiring.servoPowerTable.colFrom"),
          t("wiring.servoPowerTable.colTo"),
          t("wiring.reference.colWire"),
        ]}
        rows={[
          [
            t("wiring.servoPowerTable.psuPlus"),
            <span key="to-plus">
              <Trans
                t={t}
                i18nKey="wiring.servoPowerTable.toPositive"
                components={{ pin: <Pin /> }}
              />
            </span>,
            <WireSwatch key="wire" wire="psuPositive" />,
          ],
          [
            t("wiring.servoPowerTable.psuMinus"),
            <span key="to-minus">
              <Trans
                t={t}
                i18nKey="wiring.servoPowerTable.toNegative"
                values={{ board: board.shortName }}
                components={{
                  pin: <Pin />,
                  em: <em className="font-semibold not-italic" />,
                }}
              />
            </span>,
            <WireSwatch key="wire" wire="psuNegative" />,
          ],
        ]}
      />
    </WiringReference>
  );
}

export function IrSensorWiringReference() {
  const { t } = useTranslation("build");
  const { moduleCount, boardType, usingKit } = useBuildSetup();
  const board = BOARD_INFO[boardType];
  const isEsp32 = boardType === "esp32";
  const isPi = isPiBoard(boardType);
  const prefix = isEsp32 ? "GPIO" : "D";

  const rows = [
    ...Array.from({ length: moduleCount }, (_, i) => [
      t("wiring.irTable.moduleGate", { n: i + 1 }),
      <Pin key="pin">
        {isPi
          ? `${t("pi.pin")} ${board.physicalIrPins?.[i]}`
          : `${prefix}${board.irPins[i]}`}
      </Pin>,
      <WireSwatch key="wire" wire="irSignal" />,
    ]),
    [
      t("wiring.irTable.hopperThroat"),
      <Pin key="pin">
        {isPi
          ? `${t("pi.pin")} ${board.physicalHopperPin}`
          : `${prefix}${board.hopperIrPin}`}
      </Pin>,
      <WireSwatch key="wire" wire="irSignal" />,
    ],
  ];

  return (
    <WiringReference
      anchorKey="ir-sensors"
      title={t("wiring.sections.irSensors.title")}
      notice={usingKit ? <KitSensorColorsCallout /> : undefined}
      description={
        <Trans
          t={t}
          i18nKey="wiring.irSensors.description"
          values={{ count: moduleCount + 1, board: board.shortName }}
          components={{
            strong: <strong className="text-foreground" />,
            pin: <Pin />,
          }}
        />
      }
      footnote={
        isPi
          ? t("pi.sensors")
          : t("wiring.irSensors.powerNote", { board: board.shortName, voltage: board.logicVoltage })
      }
    >
      <WiringTable
        columns={[
          t("wiring.irTable.colSensor"),
          t("wiring.irTable.colPin"),
          t("wiring.reference.colSignalWire"),
        ]}
        rows={rows}
      />
    </WiringReference>
  );
}

export function ChannelMapWiringReference() {
  const { t } = useTranslation("build");
  const { moduleCount } = useBuildSetup();
  const lastModuleChannel = moduleCount * 3;

  const rows: [string, string][] = [
    ...Array.from({ length: moduleCount }, (_, m) => m + 1).flatMap((n) =>
      (["bottom", "paddle", "pusher"] as const).map(
        (part, offset): [string, string] => [
          String((n - 1) * 3 + offset),
          t("wiring.channelMap.modulePart", {
            n,
            part: t(`wiring.parts.${part}`),
          }),
        ],
      ),
    ),
    ...Array.from(
      { length: PCA9685_FEEDER_CHANNEL - lastModuleChannel },
      (_, i): [string, string] => [
        String(lastModuleChannel + i),
        t("wiring.channelMap.unused"),
      ],
    ),
    [String(PCA9685_FEEDER_CHANNEL), t("wiring.channelMap.feeder")],
  ];

  return (
    <WiringReference
      anchorKey="channel-map"
      title={t("wiring.sections.channelMap.title")}
    >
      <WiringTable
        columns={[
          t("wiring.channelTable.colCh"),
          t("wiring.channelTable.colAssignment"),
        ]}
        rows={rows.map(([ch, assignment]) => [
          <span key="ch" className="font-mono tabular-nums">
            {ch}
          </span>,
          assignment,
        ])}
      />
    </WiringReference>
  );
}
