import { Button } from "@/components/ui/button";
import { SliderField } from "@/components/slider-field";
import type { ToFCalibration, ToFSensor } from "@magic-vault/shared";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { IconRestore } from "@tabler/icons-react";
import { DEFAULT_TOF_CALIBRATION } from "@magic-vault/shared";

interface ToFCalibrationPanelProps {
  tofCalibration?: ToFCalibration;
  moduleCount: number;
  onCalibrationChange: (calibration: ToFCalibration) => void;
  canCalibrate: boolean;
}

export function ToFCalibrationPanel({
  tofCalibration,
  moduleCount,
  onCalibrationChange,
  canCalibrate,
}: ToFCalibrationPanelProps) {
  const { t } = useTranslation("calibration");
  const [calibration, setCalibration] = useState<ToFCalibration>(
    tofCalibration ?? DEFAULT_TOF_CALIBRATION
  );

  const handleSensorPositionChange = (sensorId: string, position: number) => {
    const updated = {
      ...calibration,
      sensors: calibration.sensors.map((sensor) =>
        sensor.id === sensorId ? { ...sensor, position } : sensor
      ),
    };
    setCalibration(updated);
    onCalibrationChange(updated);
  };

  const handleReferenceDistanceChange = (distance: number) => {
    const updated = {
      ...calibration,
      referenceDistance: distance,
    };
    setCalibration(updated);
    onCalibrationChange(updated);
  };

  const handleAccuracyThresholdChange = (threshold: number) => {
    const updated = {
      ...calibration,
      accuracyThreshold: threshold,
    };
    setCalibration(updated);
    onCalibrationChange(updated);
  };

  const handleReset = () => {
    setCalibration(DEFAULT_TOF_CALIBRATION);
    onCalibrationChange(DEFAULT_TOF_CALIBRATION);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6" data-tour="tof-calibration-panel">
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">{t("tof.title")}</h3>
          <Button
            variant="outline"
            size="sm"
            onClick={handleReset}
            disabled={!canCalibrate}
            icon={<IconRestore size={16} />}
          >
            {t("common:resetToDefaults")}
          </Button>
        </div>

        <SliderField
          label={t("tof.referenceDistance")}
          value={calibration.referenceDistance}
          min={10}
          max={500}
          step={5}
          onChange={handleReferenceDistanceChange}
          disabled={!canCalibrate}
          unit="mm"
        />

        <SliderField
          label={t("tof.accuracyThreshold")}
          value={calibration.accuracyThreshold}
          min={1}
          max={50}
          step={1}
          onChange={handleAccuracyThresholdChange}
          disabled={!canCalibrate}
          unit="mm"
        />
      </div>

      <div className="flex flex-col gap-4">
        <h4 className="text-sm font-medium">{t("tof.sensors")}</h4>
        <div className="space-y-3">
          {calibration.sensors.map((sensor) => (
            <div key={sensor.id} className="border rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">{sensor.name}</span>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={sensor.enabled}
                    disabled={!canCalibrate}
                    onChange={(e) => {
                      const updated = {
                        ...calibration,
                        sensors: calibration.sensors.map((s) =>
                          s.id === sensor.id ? { ...s, enabled: e.target.checked } : s
                        ),
                      };
                      setCalibration(updated);
                      onCalibrationChange(updated);
                    }}
                    className="rounded"
                  />
                  <span className="text-xs">{t("common:enabled")}</span>
                </label>
              </div>
              <SliderField
                label={t("tof.sensorPosition")}
                value={sensor.position}
                min={0}
                max={200}
                step={5}
                onChange={(pos) => handleSensorPositionChange(sensor.id, pos)}
                disabled={!canCalibrate || !sensor.enabled}
                unit="mm"
              />
            </div>
          ))}

          {moduleCount > calibration.sensors.length && (
            <div className="mt-4 pt-3 border-t">
              <h5 className="text-xs font-medium text-gray-500 mb-3">
                {t("tof.irFallback")}
              </h5>
              {Array.from({
                length: moduleCount - calibration.sensors.length,
              }).map((_, idx) => (
                <div
                  key={`ir-${idx}`}
                  className="border rounded-lg p-3 mb-3 bg-gray-50 opacity-60"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-500">
                      {t("tof.module", {
                        number: calibration.sensors.length + idx + 1,
                      })}
                    </span>
                    <span className="text-xs text-gray-400">
                      {t("tof.irCalibration")}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400">
                    {t("tof.irPotentiometerNote")}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
