// Phone: the OS keychain (expo-secure-store). Browser preview: localStorage, so the app
// can run on the web for previews. Same three calls the app already uses.
import * as Native from "expo-secure-store";
import { Platform } from "react-native";

const web = Platform.OS === "web";
const ls = () => (typeof localStorage === "undefined" ? null : localStorage);

export async function getItemAsync(key: string): Promise<string | null> {
  return web ? (ls()?.getItem(key) ?? null) : Native.getItemAsync(key);
}
export async function setItemAsync(key: string, value: string): Promise<void> {
  if (web) ls()?.setItem(key, value);
  else await Native.setItemAsync(key, value);
}
export async function deleteItemAsync(key: string): Promise<void> {
  if (web) ls()?.removeItem(key);
  else await Native.deleteItemAsync(key);
}
