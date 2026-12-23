import { Tabs } from "expo-router";
import type { ColorValue } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { paths } from "@/components/art/nav-paths";
import { useLang } from "~/lib/lang";
import { useColors, useFonts } from "~/lib/theme";

function Icon({ name, color }: { name: keyof typeof paths; color: ColorValue }) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d={paths[name]} />
    </Svg>
  );
}

export default function TabLayout() {
  const { t } = useLang();
  const c = useColors();
  const f = useFonts();
  const insets = useSafeAreaInsets();
  const tab = (name: keyof typeof paths) => ({
    title: t(name),
    tabBarIcon: ({ color }: { color: ColorValue }) => <Icon name={name} color={color} />,
  });
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.accentStrong,
        tabBarInactiveTintColor: c.muted,
        tabBarActiveBackgroundColor: c.peach,
        tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.line, height: 66 + insets.bottom, paddingTop: 6, paddingBottom: insets.bottom + 8 },
        tabBarItemStyle: { borderRadius: 14, marginHorizontal: 4 },
        tabBarLabelStyle: { fontFamily: f.bold, fontSize: 12, lineHeight: 16 },
      }}
    >
      <Tabs.Screen name="index" options={tab("Home")} />
      <Tabs.Screen name="meals" options={tab("Meals")} />
      <Tabs.Screen name="bazar" options={tab("Bazar")} />
      <Tabs.Screen name="hisab" options={tab("Hisab")} />
    </Tabs>
  );
}
