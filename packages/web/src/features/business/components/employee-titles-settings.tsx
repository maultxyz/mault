import { Callout } from "@/components/callout";
import { DeleteDialog } from "@/components/delete-dialog";
import { DividedRowsSkeleton } from "@/components/divided-rows-skeleton";
import { SettingsSection } from "@/components/settings-section";
import { Button } from "@/components/ui/button";
import { deleteEmployeeTitle, saveEmployeeTitle } from "@/features/business/api/business";
import { useBusinessAction } from "@/features/business/api/use-business";
import { useEmployeeTitles } from "@/features/business/api/use-employee-titles";
import { EmployeeTitleDialog } from "@/features/business/components/employee-title-dialog";
import { type EmployeeTitle, EMPLOYEE_TITLES_MAX, grantedPermissionCounts } from "@magic-vault/shared";
import { IconPencil, IconPlus, IconTrash } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function EmployeeTitlesSettings() {
  const { t } = useTranslation("business");
  const runAction = useBusinessAction();
  const { isAvailable, isLoading, isError, titles, members, canEdit } = useEmployeeTitles();
  const [editing, setEditing] = useState<EmployeeTitle | "new" | null>(null);
  const [deleting, setDeleting] = useState<EmployeeTitle | null>(null);
  if (!isAvailable) return null;

  return (
    <SettingsSection
      heading={t("settings.employeeTitles.heading")}
      description={t("settings.employeeTitles.description")}
      action={
        canEdit && titles.length < EMPLOYEE_TITLES_MAX ? (
          <Button variant="outline" onClick={() => setEditing("new")}>
            <IconPlus />
            {t("settings.employeeTitles.add")}
          </Button>
        ) : undefined
      }
    >
      {isLoading && <DividedRowsSkeleton leading="none" />}
      {isError && <Callout variant="error">{t("settings.employeeTitles.loadFailed")}</Callout>}
      {!isLoading && !isError && !canEdit && (
        <p className="text-xs text-foreground/70">{t("settings.employeeTitles.ownersOnly")}</p>
      )}
      {!isLoading && !isError && titles.length === 0 && (
        <p className="text-sm text-foreground/70">{t("settings.employeeTitles.empty")}</p>
      )}
      {titles.length > 0 && (
        <ul className="divide-y divide-border">
          {titles.map((title) => {
            const people = members.filter((member) => member.titleGuid === title.guid);
            const granted = grantedPermissionCounts(title.permissions);
            return (
              <li key={title.guid} className="flex items-center gap-3 py-2.5 md:px-3 md:py-2">
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm font-medium">{title.name}</span>
                  <span className="text-xs text-foreground/70">
                    {granted.length > 0
                      ? granted
                          .map(({ stage, count, total }) =>
                            t("settings.employeeTitles.granted", { stage: t(`stages.${stage}`), granted: count, total }),
                          )
                          .join(" · ")
                      : t("settings.employeeTitles.noPermissions")}
                  </span>
                  <span className="text-xs text-foreground/70">
                    {people.length > 0
                      ? people.map((member) => member.name).join(", ")
                      : t("settings.employeeTitles.nobody")}
                  </span>
                </div>
                {canEdit && (
                  <div className="flex shrink-0 gap-1.5">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t("settings.employeeTitles.edit", { name: title.name })}
                      onClick={() => setEditing(title)}
                    >
                      <IconPencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t("settings.employeeTitles.delete", { name: title.name })}
                      onClick={() => setDeleting(title)}
                    >
                      <IconTrash />
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {editing && (
        <EmployeeTitleDialog
          title={editing === "new" ? null : editing}
          titles={titles}
          members={members}
          onOpenChange={(open) => !open && setEditing(null)}
          onSave={async (title, input) =>
            (await runAction(
              () => saveEmployeeTitle(title?.guid ?? null, input),
              t("settings.employeeTitles.saved"),
            )) !== null
          }
        />
      )}
      <DeleteDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={t("settings.employeeTitles.deleteTitle", { name: deleting?.name ?? "" })}
        description={t("settings.employeeTitles.deleteDescription")}
        confirm={{ type: "simple" }}
        onConfirm={async () => {
          if (!deleting) return;
          await runAction(() => deleteEmployeeTitle(deleting.guid), t("settings.employeeTitles.deleted"));
          setDeleting(null);
        }}
      />
    </SettingsSection>
  );
}
