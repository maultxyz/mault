import { Platform, Share } from "react-native";

export function shareLink(linkUrl: string) {
  return Share.share(Platform.OS === "ios" ? { url: linkUrl } : { message: linkUrl });
}
