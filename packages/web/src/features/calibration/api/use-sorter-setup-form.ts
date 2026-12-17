import { saveDevice, writeDeviceToCache } from "@/features/calibration/api/devices";
import { useOrg } from "@/features/companies/api/use-organization";
import { useStationToast } from "@/features/scanner/api/use-station-toast";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  sorterSetupFormSchema,
  type Device,
  type SorterSetupFormValues,
} from "@magic-vault/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function useSorterSetupForm(device: Device | null | undefined) {
  const { t } = useTranslation("calibration");
  const toast = useStationToast();
  const { activeOrg } = useOrg();
  const queryClient = useQueryClient();
  const form = useForm<SorterSetupFormValues>({
    resolver: zodResolver(sorterSetupFormSchema),
    values: device ? { name: device.name, autoConnect: true } : undefined,
    defaultValues: { name: "", autoConnect: true },
    resetOptions: { keepDirtyValues: true },
  });

  const save = async (): Promise<boolean> => {
    if (!device) return true;
    let saved = false;
    await form.handleSubmit(async (values) => {
      if (values.name === device.name && values.autoConnect === device.autoConnect) {
        saved = true;
        return;
      }
      const result = await saveDevice(device.guid, {
        name: values.name,
        autoConnect: values.autoConnect,
      }).catch(() => null);
      if (!result?.success || !result.data) {
        toast.error(t("setupWizard.sorter.saveFailed"));
        return;
      }
      writeDeviceToCache(queryClient, activeOrg?.id, result.data);
      saved = true;
    })();
    return saved;
  };

  return { form, save };
}
