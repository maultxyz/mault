import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { DynamicDialog } from "@/components/ui/responsive-dialog";
import { RaspberryPiSetupSteps } from "@/features/raspberry-pis/components/raspberry-pi-setup-steps";
import { RASPBERRY_PI_SETUP_FORM_ID } from "@/lib/constants/raspberry-pis";
import type {
  RaspberryPiSetupResult,
  SetupRaspberryPiDialogProps,
} from "@/lib/interfaces/raspberry-pis";
import {
  PI_SETUP_DEFAULT_WIFI_COUNTRY,
  piHostSetupFormSchema,
  piHostsAddedSince,
  type PiHostSetupFormInput,
  type PiHostSetupFormValues,
} from "@magic-vault/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconLoader2 } from "@tabler/icons-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

function browserWifiCountry(): string {
  const region = new Intl.Locale(navigator.language).maximize().region;
  return region && /^[A-Z]{2}$/.test(region) ? region : PI_SETUP_DEFAULT_WIFI_COUNTRY;
}

export function SetupRaspberryPiDialog({
  open,
  onOpenChange,
  hosts,
  onCreateSetupCode,
}: SetupRaspberryPiDialogProps) {
  const { t } = useTranslation("settings");
  const [result, setResult] = useState<RaspberryPiSetupResult | null>(null);
  const form = useForm<PiHostSetupFormInput, unknown, PiHostSetupFormValues>({
    resolver: zodResolver(piHostSetupFormSchema),
    defaultValues: { name: "", wifiName: "", wifiPassword: "", wifiCountry: browserWifiCountry() },
  });
  const linkedHostGuid = result ? piHostsAddedSince(hosts, result.knownHostGuids)[0] : undefined;
  const linkedHost = hosts.find((host) => host.guid === linkedHostGuid) ?? null;

  async function createSetupCode(values: PiHostSetupFormValues) {
    const created = await onCreateSetupCode(values.name).catch(() => null);
    if (!created) return;
    setResult({
      configFile: {
        setupCode: created.code,
        wifiName: values.wifiName,
        wifiPassword: values.wifiPassword,
        wifiCountry: values.wifiCountry,
      },
      expiresAt: created.expiresAt,
      knownHostGuids: new Set(hosts.map((host) => host.guid)),
    });
  }

  function changeOpen(isOpen: boolean) {
    if (!isOpen) {
      setResult(null);
      form.reset();
    }
    onOpenChange(isOpen);
  }

  return (
    <DynamicDialog
      open={open}
      onOpenChange={changeOpen}
      title={t("raspberryPis.setup.title")}
      description={result ? undefined : t("raspberryPis.setup.description")}
      footer={
        result ? (
          <Button type="button" variant={linkedHost ? "default" : "outline"} className="w-full" onClick={() => changeOpen(false)}>
            {t("raspberryPis.setup.done")}
          </Button>
        ) : (
          <Button
            type="submit"
            form={RASPBERRY_PI_SETUP_FORM_ID}
            disabled={form.formState.isSubmitting}
            className="w-full"
          >
            {form.formState.isSubmitting && <IconLoader2 className="animate-spin" />}
            {t("raspberryPis.setup.create")}
          </Button>
        )
      }
    >
      {result ? (
        <RaspberryPiSetupSteps result={result} linkedHost={linkedHost} />
      ) : (
        <form
          id={RASPBERRY_PI_SETUP_FORM_ID}
          className="flex flex-col gap-4 md:gap-2"
          onSubmit={form.handleSubmit(createSetupCode)}
        >
          <Field data-invalid={!!form.formState.errors.name}>
            <FieldLabel htmlFor="raspberry-pi-setup-name">{t("raspberryPis.nameLabel")}</FieldLabel>
            <Input
              id="raspberry-pi-setup-name"
              placeholder={t("raspberryPis.namePlaceholder")}
              autoFocus
              {...form.register("name")}
            />
            <FieldError errors={[form.formState.errors.name]} />
          </Field>
          <Field data-invalid={!!form.formState.errors.wifiName}>
            <FieldLabel htmlFor="raspberry-pi-setup-wifi-name">{t("raspberryPis.setup.wifiNameLabel")}</FieldLabel>
            <Input
              id="raspberry-pi-setup-wifi-name"
              autoComplete="off"
              spellCheck={false}
              {...form.register("wifiName")}
            />
            <FieldDescription>{t("raspberryPis.setup.wifiNameDescription")}</FieldDescription>
            <FieldError errors={[form.formState.errors.wifiName]} />
          </Field>
          <Field data-invalid={!!form.formState.errors.wifiPassword}>
            <FieldLabel htmlFor="raspberry-pi-setup-wifi-password">
              {t("raspberryPis.setup.wifiPasswordLabel")}
            </FieldLabel>
            <Input
              id="raspberry-pi-setup-wifi-password"
              type="password"
              autoComplete="off"
              {...form.register("wifiPassword")}
            />
            <FieldDescription>{t("raspberryPis.setup.wifiPasswordDescription")}</FieldDescription>
            <FieldError errors={[form.formState.errors.wifiPassword]} />
          </Field>
          <Field data-invalid={!!form.formState.errors.wifiCountry}>
            <FieldLabel htmlFor="raspberry-pi-setup-wifi-country">
              {t("raspberryPis.setup.wifiCountryLabel")}
            </FieldLabel>
            <Input
              id="raspberry-pi-setup-wifi-country"
              autoComplete="off"
              autoCapitalize="characters"
              maxLength={2}
              spellCheck={false}
              {...form.register("wifiCountry")}
            />
            <FieldDescription>{t("raspberryPis.setup.wifiCountryDescription")}</FieldDescription>
            <FieldError errors={[form.formState.errors.wifiCountry]} />
          </Field>
        </form>
      )}
    </DynamicDialog>
  );
}
