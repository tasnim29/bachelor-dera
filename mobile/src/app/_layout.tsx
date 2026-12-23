import { BalooDa2_500Medium, BalooDa2_700Bold, BalooDa2_800ExtraBold } from "@expo-google-fonts/baloo-da-2";
import { Nunito_500Medium, Nunito_700Bold } from "@expo-google-fonts/nunito";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Loading } from "~/components/ui";
import { LangProvider, useLang } from "~/lib/lang";
import { SessionProvider, useSession } from "~/lib/session";
import { useColors } from "~/lib/theme";

function Screens() {
  const { token } = useSession();
  const { t } = useLang();
  const c = useColors();
  if (token === undefined) return <Loading />;
  const header = { headerStyle: { backgroundColor: c.page }, headerTintColor: c.ink, headerShadowVisible: false };
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.page } }}>
      <Stack.Protected guard={!!token}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="profile" options={{ ...header, headerShown: true, title: t("Profile") }} />
        <Stack.Screen name="wrapped" options={{ ...header, headerShown: true, title: t("Mess Wrapped") }} />
        <Stack.Screen name="add-bazar" options={{ ...header, headerShown: true, title: t("Add bazar"), presentation: "modal" }} />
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
