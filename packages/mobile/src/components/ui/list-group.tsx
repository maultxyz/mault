import { Children, Fragment, isValidElement } from "react";
import { View } from "react-native";
import { ListDivider } from "@/components/ui/list-divider";
import { useTheme } from "@/hooks/use-theme";
import { SURFACE_RADIUS } from "@/lib/constants/theme";
import type { ListGroupProps } from "@/lib/interfaces/ui";

export function ListGroup({ children }: ListGroupProps) {
  const colors = useTheme();
  const rows = Children.toArray(children).filter(isValidElement);
  if (rows.length === 0) return null;
  return (
    <View
      style={{
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: SURFACE_RADIUS,
        borderCurve: "continuous",
        overflow: "hidden",
      }}
    >
      {rows.map((row, index) => (
        <Fragment key={row.key ?? index}>
          {index > 0 ? <ListDivider /> : null}
          {row}
        </Fragment>
      ))}
    </View>
  );
}
