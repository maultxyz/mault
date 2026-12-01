import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { useGuestBlock } from "@/features/guest-moderation/api/guest-moderation";
import { GuestReportSheet } from "@/features/guest-moderation/components/guest-report-sheet";
import { SPACING } from "@/lib/constants/theme";
import type { GuestModerationRowsProps } from "@/lib/interfaces/guest-moderation";

export function GuestModerationRows({ target, guestName, isGuestBlocked }: GuestModerationRowsProps) {
  const { t } = useTranslation();
  const block = useGuestBlock();
  const [isReporting, setIsReporting] = useState(false);

  return (
    <View style={{ gap: SPACING.xs }}>
      <ListGroup>
        <ListRow icon="flag" title={t("guestModeration.report")} onPress={() => setIsReporting(true)} />
        <ListRow
          icon={isGuestBlocked ? "check" : "ban"}
          title={t(isGuestBlocked ? "guestModeration.unblock" : "guestModeration.block")}
          disabled={block.isPending}
          onPress={() => block.mutate({ target, guestName, blocks: !isGuestBlocked })}
        />
      </ListGroup>
      <AppText size="xs" tone="secondary">
        {t(isGuestBlocked ? "guestModeration.blockedNote" : "guestModeration.blockHint")}
      </AppText>
      <GuestReportSheet
        target={isReporting ? target : null}
        guestName={guestName}
        onClose={() => setIsReporting(false)}
      />
    </View>
  );
}
