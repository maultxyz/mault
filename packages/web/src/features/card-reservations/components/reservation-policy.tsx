import { Button } from "@/components/ui/button";
import {
  RESERVATION_POLICY_COLLAPSED_MAX_LENGTH,
  RESERVATION_POLICY_COLLAPSED_MAX_LINES,
} from "@/lib/constants/card-reservations";
import type { ReservationPolicyProps } from "@/lib/interfaces/card-reservations";
import { cn } from "@/lib/utils";
import { IconChevronDown } from "@tabler/icons-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";

export function ReservationPolicy({ policy }: ReservationPolicyProps) {
  const { t } = useTranslation("cards");
  const headingId = useId();
  const textId = useId();
  const [isExpanded, setIsExpanded] = useState(false);
  const isLong =
    policy.length > RESERVATION_POLICY_COLLAPSED_MAX_LENGTH ||
    policy.split("\n").length > RESERVATION_POLICY_COLLAPSED_MAX_LINES;

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col items-start gap-1.5 rounded-lg bg-foreground/6 p-3"
    >
      <h3 id={headingId} className="text-control font-medium">
        {t("reservations.policyTitle")}
      </h3>
      <p
        id={textId}
        className={cn(
          "w-full text-control break-words whitespace-pre-line",
          isLong && !isExpanded && "line-clamp-6",
        )}
      >
        {policy}
      </p>
      {isLong && (
        <Button
          type="button"
          variant="outline"
          aria-expanded={isExpanded}
          aria-controls={textId}
          onClick={() => setIsExpanded((current) => !current)}
        >
          {t(isExpanded ? "reservations.policyShowLess" : "reservations.policyShowAll")}
          <IconChevronDown className={cn(isExpanded && "rotate-180")} />
        </Button>
      )}
    </section>
  );
}
