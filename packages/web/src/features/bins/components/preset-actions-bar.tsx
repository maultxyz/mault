import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { EditingPresetMenu } from "@/features/bins/components/editing-preset-menu";
import { PresetActionDialogs } from "@/features/bins/components/preset-action-dialogs";
import { useDataSectionOn } from "@/features/data-sections/api/use-data-section-on";
import type { PresetDialog } from "@/lib/interfaces/bins";
import {
  IconClockHour3,
  IconPencil,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function PresetActionsBar() {
  const { t } = useTranslation("bins");
  const { sets, selectedSet, isPresetMutating } = useBinConfigs();
  const [openDialog, setOpenDialog] = useState<PresetDialog | null>(null);
  const showsChangeHistory = useDataSectionOn("changeHistory");

  const actions = [
    {
      dialog: "create" as const,
      label: t("presetSelector.newSetTitle"),
      icon: <IconPlus />,
      disabled: isPresetMutating,
    },
    {
      dialog: "rename" as const,
      label: t("presetSelector.renameSetTitle"),
      icon: <IconPencil />,
      disabled: !selectedSet || isPresetMutating,
    },
    ...(showsChangeHistory
      ? [
          {
            dialog: "history" as const,
            label: t("presetSelector.viewHistory"),
            icon: <IconClockHour3 />,
            disabled: !selectedSet,
          },
        ]
      : []),
    {
      dialog: "delete" as const,
      label: t("presetSelector.deleteSetTitle"),
      icon: <IconTrash />,
      disabled: !selectedSet || isPresetMutating || sets.length <= 1,
    },
  ];

  return (
    <Field className="shrink-0">
      <FieldLabel>{t("presetSelector.presetToEdit")}</FieldLabel>
      <ButtonGroup className="w-full">
        <EditingPresetMenu />
        {actions.map((action) => (
          <Tooltip key={action.dialog}>
            <TooltipTrigger
              render={
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={action.label}
                  disabled={action.disabled}
                  onClick={() => setOpenDialog(action.dialog)}
                >
                  {action.icon}
                </Button>
              }
            />
            <TooltipContent>{action.label}</TooltipContent>
          </Tooltip>
        ))}
      </ButtonGroup>
      <PresetActionDialogs
        openDialog={openDialog}
        onOpenDialogChange={setOpenDialog}
      />
    </Field>
  );
}
