import { BalooDa2_500Medium, BalooDa2_700Bold, BalooDa2_800ExtraBold } from "@expo-google-fonts/baloo-da-2";
import { Nunito_500Medium, Nunito_700Bold } from "@expo-google-fonts/nunito";
import { useFonts } from "expo-font";
import * as Notifications from "expo-notifications";
import { router, Stack } from "expo-router";
import { useEffect } from "react";
import { AppState } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Loading } from "~/components/ui";
import { LangProvider, useLang } from "~/lib/lang";
import { syncReminders } from "~/lib/reminders";
import { SessionProvider, useSession } from "~/lib/session";
import { useColors } from "~/lib/theme";

/** Sets the reminders again when the app opens, and opens the screen a tapped reminder points to. */
function useReminders() {
  const { token, call } = useSession();
  const { lang } = useLang();
  useEffect(() => {
    if (!token) return;
    const sync = () => syncReminders((path) => call(path), lang);
    sync();
    const opened = AppState.addEventListener("change", (state) => state === "active" && sync());
    const tapped = Notifications.addNotificationResponseReceivedListener((response) => {
      const url = response.notification.request.content.data?.url;
      if (url === "/meals" || url === "/bazar") router.navigate(url);
    });
    return () => {
      opened.remove();
      tapped.remove();
    };
  }, [token, call, lang]);
}

function Screens() {
  const { token } = useSession();
  const { t } = useLang();
  const c = useColors();
  useReminders();
  if (token === undefined) return <Loading />;
  const header = { headerStyle: { backgroundColor: c.page }, headerTintColor: c.ink, headerShadowVisible: false };
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.page } }}>
      <Stack.Protected guard={!!token}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="profile" options={{ ...header, headerShown: true, title: t("Profile") }} />
        <Stack.Screen name="wrapped" options={{ ...header, headerShown: true, title: t("Mess Wrapped") }} />
        <Stack.Screen name="add-bazar" options={{ ...header, headerShown: true, title: t("Add bazar"), presentation: "modal" }} />
        <Stack.Screen name="deposit" options={{ ...header, headerShown: true, title: t("Who gave money?"), presentation: "modal" }} />
        <Stack.Screen name="bill" options={{ ...header, headerShown: true, title: t("Add a shared bill"), presentation: "modal" }} />
        <Stack.Screen name="rent" options={{ ...header, headerShown: true, title: t("Rent"), presentation: "modal" }} />
        <Stack.Screen name="fixed-bills" options={{ ...header, headerShown: true, title: t("Bills that are the same every month"), presentation: "modal" }} />
        <Stack.Screen name="schedule" options={{ ...header, headerShown: true, title: t("Whose bazar day?") }} />
        <Stack.Screen name="day" options={{ ...header, headerShown: true, title: t("Change"), presentation: "modal" }} />
        <Stack.Screen name="remove" options={{ ...header, headerShown: true, title: t("Remove"), presentation: "modal" }} />
        <Stack.Screen name="report" options={{ ...header, headerShown: true, title: t("Month report") }} />
      </Stack.Protected>
      <Stack.Protected guard={!token}>
        <Stack.Screen name="login" />
        <Stack.Screen name="signup" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ BalooDa2_500Medium, BalooDa2_700Bold, BalooDa2_800ExtraBold, Nunito_500Medium, Nunito_700Bold });
  return (
    <SafeAreaProvider>
      <LangProvider>
        <SessionProvider>
          <StatusBar style="auto" />
          {fontsLoaded ? <Screens /> : <Loading />}
        </SessionProvider>
      </LangProvider>
    </SafeAreaProvider>
  );
}
