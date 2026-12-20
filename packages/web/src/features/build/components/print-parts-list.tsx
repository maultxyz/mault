import { usePrintPartEntries } from "@/features/build/api/use-print-part-entries";
import { useTranslation } from "react-i18next";

export function PrintPartsList() {
  const { t } = useTranslation("build");
  const { entries, isBreakoutBoard } = usePrintPartEntries();

  return (
    <table className="w-full border-collapse text-sm">
      <thead>
        <tr className="border-b text-left">
          <th className="py-1 pr-3 font-medium">{t("print.plateColumn")}</th>
          <th className="py-1 pr-3 font-medium">{t("print.partColumn")}</th>
          <th className="py-1 font-medium">{t("print.countColumn")}</th>
        </tr>
      </thead>
      <tbody>
        {entries
          .filter(({ count }) => count !== 0)
          .map(({ part, plate, count }) => (
            <tr key={part} className="border-b">
              <td className="py-1 pr-3 font-mono tabular-nums">{plate}</td>
              <td className="py-1 pr-3">
                {part === "circuitBoardPlate" && isBreakoutBoard
                  ? t("printModel.parts.circuitBoardPlateBreakout")
                  : t(`printModel.parts.${part}`)}
              </td>
              <td className="py-1 font-mono tabular-nums">
                {count === null ? "" : t("printModel.count", { count })}
              </td>
            </tr>
          ))}
      </tbody>
    </table>
  );
}
