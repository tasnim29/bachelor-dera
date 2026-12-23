import { Alert, Platform } from "react-native";

/** Asks before something that can't be undone. Browsers, used only for testing, have no alert with buttons. */
export function confirm(title: string, message: string, yes: string, no: string, action: () => void) {
  if (Platform.OS === "web") {
    if (globalThis.confirm?.(`${title}\n\n${message}`)) action();
    return;
  }
  Alert.alert(title, message, [
    { text: no, style: "cancel" },
    { text: yes, style: "destructive", onPress: action },
  ]);
}

/** Today in Bangladesh, where every mess is. */
export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date());
