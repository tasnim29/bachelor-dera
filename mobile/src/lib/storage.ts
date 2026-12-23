// Small values kept on the phone. The login token goes in the phone's secure storage.
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

// Secure storage doesn't exist in a browser, which is only used for testing the app.
const web = Platform.OS === "web";

export async function read(key: string): Promise<string | null> {
  if (web) return globalThis.localStorage?.getItem(key) ?? null;
  return SecureStore.getItemAsync(key);
}

export async function write(key: string, value: string | null): Promise<void> {
  if (web) {
    if (value === null) globalThis.localStorage?.removeItem(key);
    else globalThis.localStorage?.setItem(key, value);
    return;
  }
  if (value === null) await SecureStore.deleteItemAsync(key);
  else await SecureStore.setItemAsync(key, value);
}
