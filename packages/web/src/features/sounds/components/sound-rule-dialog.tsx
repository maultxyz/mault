import { RuleDialogFields } from "@/components/rule-dialog-fields";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useOrg } from "@/features/companies/api/use-organization";
import {
  addSoundRule,
  soundRuleCountQueryOptions,
  soundRulesQueryOptions,
  updateSoundRule,
} from "@/features/sounds/api/sounds";
import type { SoundRuleDialogProps } from "@/lib/interfaces/sounds";
import { newRuleGroup } from "@/lib/rule-groups";
import { useUsesRuleLogicBuilder } from "@/features/bins/api/use-uses-rule-logic-builder";
import { toast } from "@/lib/toast";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  soundRuleFormSchema,
  type SoundRuleFormValues,
  type SoundRuleInput,
} from "@magic-vault/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

function emptyValues(
  rule: SoundRuleDialogProps["rule"],
  firstClipGuid: string | undefined,
  usesRuleLogicBuilder: boolean,
): SoundRuleFormValues {
  return {
    name: rule?.name ?? "",
    clipGuid: rule?.clipGuid ?? firstClipGuid ?? "",
    isEnabled: rule?.isEnabled ?? true,
    rules: rule?.rules ?? newRuleGroup(usesRuleLogicBuilder),
  };
}

export function SoundRuleDialog({
  open,
  onOpenChange,
  rule,
  gameGuid,
  clips,
}: SoundRuleDialogProps) {
  const { t } = useTranslation("sounds");
  const { activeOrg } = useOrg();
  const queryClient = useQueryClient();
  const firstClipGuid = clips[0]?.guid;
  const usesRuleLogicBuilder = useUsesRuleLogicBuilder();
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SoundRuleFormValues>({
    resolver: zodResolver(soundRuleFormSchema),
    defaultValues: emptyValues(rule, firstClipGuid, usesRuleLogicBuilder),
  });

  useEffect(() => {
    if (open) reset(emptyValues(rule, firstClipGuid, usesRuleLogicBuilder));
  }, [open, rule, firstClipGuid, usesRuleLogicBuilder, reset]);

  const save = useMutation({
    mutationFn: (input: SoundRuleInput) =>
      rule ? updateSoundRule(rule.guid, input) : addSoundRule(gameGuid, input),
    onSuccess: (result) => {
      if (!result.success || !result.data) {
        toast.error(result.message || t("ruleDialog.saveFailed"));
        return;
      }
      queryClient.setQueryData(
        soundRulesQueryOptions(activeOrg?.id, gameGuid).queryKey,
        result.data,
      );
      void queryClient.invalidateQueries({
        queryKey: soundRuleCountQueryOptions(activeOrg?.id).queryKey,
      });
      onOpenChange(false);
    },
    onError: () => toast.error(t("ruleDialog.saveFailed")),
  });

  const onSubmit = (values: SoundRuleFormValues) =>
    save.mutate({
      name: values.name,
      clipGuid: values.clipGuid,
      isEnabled: values.isEnabled,
      rules: values.rules,
    });

  return (
    <Dialog drawerOnMobile={false} open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4 md:gap-2">
          <DialogHeader>
            <DialogTitle>
              {rule ? t("ruleDialog.editTitle") : t("ruleDialog.addTitle")}
            </DialogTitle>
            <DialogDescription>{t("ruleDialog.description")}</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 md:gap-2 sm:grid-cols-2">
            <Field data-invalid={!!errors.name}>
              <Label htmlFor="sound-rule-name">{t("ruleDialog.name")}</Label>
              <Input id="sound-rule-name" {...register("name")} />
              <FieldError errors={[errors.name]} />
            </Field>
            <Field data-invalid={!!errors.clipGuid}>
              <Label>{t("ruleDialog.clip")}</Label>
              <Controller
                control={control}
                name="clipGuid"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger aria-label={t("ruleDialog.clip")}>
                      <SelectValue
                        placeholder={t("ruleDialog.clipPlaceholder")}
                      >
                        {clips.find((c) => c.guid === field.value)?.name}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {clips.map((clip) => (
                        <SelectItem key={clip.guid} value={clip.guid}>
                          {clip.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <FieldError errors={[errors.clipGuid]} />
            </Field>
          </div>

          <RuleDialogFields
            control={control}
            rulesError={errors.rules}
            isPending={save.isPending}
            labels={{
              enabled: t("ruleDialog.enabled"),
              conditions: t("ruleDialog.conditions"),
              cancel: t("ruleDialog.cancel"),
              save: t("ruleDialog.save"),
            }}
          />
        </form>
      </DialogContent>
    </Dialog>
  );
}
