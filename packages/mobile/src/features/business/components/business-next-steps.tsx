import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { SectionHeader } from "@/components/ui/section-header";
import { SPACING } from "@/lib/constants/theme";
import type { BusinessNextStepsProps } from "@/lib/interfaces/business";

export function BusinessNextSteps({ steps }: BusinessNextStepsProps) {
  const { t } = useTranslation();
  if (steps.length === 0) return null;
  return (
    <View style={{ gap: SPACING.sm }}>
      <SectionHeader title={t("business.nextSteps.heading")} />
      <ListGroup>
        {steps.map((step) => (
          <ListRow
            key={step.key}
            icon={step.icon}
            title={step.title}
            subtitle={step.description}
            onPress={step.onPress}
          />
        ))}
      </ListGroup>
    </View>
  );
}
