import { Host, ModalBottomSheet, RNHostView } from "@expo/ui/jetpack-compose";
import { useWindowDimensions } from "react-native";
import { PopoverColorScope } from "@/components/ui/popover-color-scope";
import { SheetContent } from "@/components/ui/sheet-content";
import { useTheme } from "@/hooks/use-theme";
import { ANDROID_SHEET_DRAG_HANDLE_HEIGHT, ANDROID_SHEET_MAX_WIDTH, ANDROID_SHEET_TOP_PADDING } from "@/lib/constants/ui";
import type { SheetProps } from "@/lib/interfaces/ui";

export function Sheet({ visible, onClose, ...contentProps }: SheetProps) {
  const colors = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  if (!visible) return null;
  return (
    <Host style={{ position: "absolute", width: 0, height: 0 }}>
      <ModalBottomSheet
        onDismissRequest={onClose}
        containerColor={colors.popover}
        contentColor={colors.foreground}
        scrimColor={colors.overlay}
      >
        <RNHostView matchContents={{ vertical: true }}>
          <PopoverColorScope>
            <SheetContent
              {...contentProps}
              contentWidth={Math.min(windowWidth, ANDROID_SHEET_MAX_WIDTH)}
              topPadding={ANDROID_SHEET_TOP_PADDING}
              dragHandleHeight={ANDROID_SHEET_DRAG_HANDLE_HEIGHT}
            />
          </PopoverColorScope>
        </RNHostView>
      </ModalBottomSheet>
    </Host>
  );
}
