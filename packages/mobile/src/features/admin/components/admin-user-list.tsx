import { PLATFORM_ADMIN_ROLE, PLATFORM_MODERATOR_ROLE } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { Pill } from "@/components/ui/pill";
import type { AdminUserListProps } from "@/lib/interfaces/admin-staff";

export function AdminUserList({ users }: AdminUserListProps) {
  const { t } = useTranslation();
  return (
    <ListGroup>
      {users.map((user) => (
        <ListRow
          key={user.id}
          title={user.name || user.email}
          subtitle={[
            user.email,
            user.orgs.length > 0 ? user.orgs.map((org) => org.name).join(", ") : t("admin.users.noOrgs"),
          ].join(" · ")}
          subtitleNumberOfLines={3}
          right={
            user.role === PLATFORM_ADMIN_ROLE ? (
              <Pill label={t("admin.users.adminBadge")} />
            ) : user.role === PLATFORM_MODERATOR_ROLE ? (
              <Pill label={t("admin.users.moderatorBadge")} />
            ) : undefined
          }
        />
      ))}
    </ListGroup>
  );
}
