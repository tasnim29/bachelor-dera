// Shared building blocks, styled like the website (docs/design.md).
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { parsePicture, type Character } from "@/features/profile/picture";
import { ApiError, SERVER } from "~/lib/api";
import { useLang } from "~/lib/lang";
import { useSession } from "~/lib/session";
import { radius, useColors, useFonts } from "~/lib/theme";

/** Loads from the API when the screen opens or comes back into view. Pull down to load again. */
export function useLoad<T>(path: string | null) {
  const { call } = useSession();
  const { t } = useLang();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const reload = useCallback(async () => {
    if (!path) return;
    setLoading(true);
    try {
      setData(await call<T>(path));
      setError(null);
    } catch (e) {
      setError(problemText(e, t));
    } finally {
      setLoading(false);
    }
  }, [path, call, t]);
  // Loads straight away, and again whenever the screen comes back into view.
  useEffect(() => {
    reload();
  }, [reload]);
  const latest = useRef(reload);
  latest.current = reload;
  const seen = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (seen.current) latest.current();
      seen.current = true;
    }, []),
  );
  return { data, error, loading, reload };
}

/** Words for anything that went wrong with a call. */
export function problemText(error: unknown, t: ReturnType<typeof useLang>["t"]): string {
  if (error instanceof ApiError && error.message) return error.message;
  if (error instanceof ApiError && error.code === "offline") return t("Couldn't reach the app. Check your internet and try again.");
  return t("Something went wrong on our side. Try again in a moment.");
}

type ScreenProps = { children: ReactNode; refreshing?: boolean; onRefresh?: () => void; edges?: ("top" | "bottom")[] };

export function Screen({ children, refreshing = false, onRefresh, edges = ["top"] }: ScreenProps) {
  const c = useColors();
  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: c.page }}>
      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.accent} /> : undefined}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Card({ children, tint, style }: { children: ReactNode; tint?: string; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return (
    <View
      style={[
        {
          backgroundColor: tint ?? c.surface,
          borderRadius: radius.card,
          padding: 18,
          gap: 10,
          shadowColor: "#3a1a08",
          shadowOpacity: 0.08,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 6 },
          elevation: 2,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/** The big orange card at the top of a screen. Use it once per screen. */
export function Hero({ children }: { children: ReactNode }) {
  const c = useColors();
  return (
    <View style={{ backgroundColor: c.heroEnd, borderRadius: radius.card, padding: 20, gap: 8, overflow: "hidden" }}>
      <View
        style={{ position: "absolute", top: -60, right: -40, width: 220, height: 220, borderRadius: 110, backgroundColor: c.hero, opacity: 0.7 }}
      />
      {children}
    </View>
  );
}

type Tone = "ink" | "muted" | "accent" | "danger" | "leaf" | "onHero" | "onAccent";
type Size = "small" | "body" | "big" | "title" | "huge";
const sizes: Record<Size, { fontSize: number; lineHeight: number }> = {
  small: { fontSize: 14, lineHeight: 20 },
  body: { fontSize: 16, lineHeight: 23 },
  big: { fontSize: 20, lineHeight: 27 },
  title: { fontSize: 26, lineHeight: 34 },
  huge: { fontSize: 44, lineHeight: 54 },
};

type WordsProps = { children: ReactNode; size?: Size; tone?: Tone; bold?: boolean; display?: boolean; style?: StyleProp<TextStyle> };

/** Text in the right font for the language, size and colour. */
export function Words({ children, size = "body", tone = "ink", bold = false, display = false, style }: WordsProps) {
  const c = useColors();
  const f = useFonts();
  const color = { ink: c.ink, muted: c.muted, accent: c.accentStrong, danger: c.danger, leaf: c.leafDeep, onHero: c.onHero, onAccent: c.onAccent }[tone];
  const fontFamily = display || size === "title" || size === "huge" ? f.display : bold ? f.bold : f.body;
  return <Text style={[{ color, fontFamily, ...sizes[size] }, style]}>{children}</Text>;
}

type ButtonProps = { label: string; onPress: () => void; kind?: "primary" | "quiet" | "danger"; busy?: boolean; disabled?: boolean; small?: boolean };

export function Button({ label, onPress, kind = "primary", busy = false, disabled = false, small = false }: ButtonProps) {
  const c = useColors();
  const f = useFonts();
  const look = {
    primary: { bg: c.accent, edge: c.accentEdge, text: c.onAccent, border: c.accent },
    quiet: { bg: c.surface, edge: c.line, text: c.ink, border: c.line },
    danger: { bg: c.surface, edge: c.line, text: c.danger, border: c.line },
  }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy, disabled }}
      disabled={busy || disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: small ? 44 : 50,
        paddingHorizontal: small ? 14 : 20,
        borderRadius: radius.control,
        backgroundColor: look.bg,
        borderWidth: 2,
        borderColor: look.border,
        borderBottomWidth: pressed ? 2 : 5,
        borderBottomColor: look.edge,
        transform: [{ translateY: pressed ? 3 : 0 }],
        alignItems: "center",
        justifyContent: "center",
        opacity: disabled ? 0.5 : 1,
      })}
    >
      {busy ? (
        <ActivityIndicator color={look.text} />
      ) : (
        <Text style={{ color: look.text, fontFamily: f.bold, fontSize: small ? 15 : 16 }}>{label}</Text>
      )}
    </Pressable>
  );
}

export function Field({ label, hint, ...input }: TextInputProps & { label: string; hint?: string }) {
  const c = useColors();
  const f = useFonts();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Words bold>{label}</Words>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={c.muted}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          minHeight: 50,
          borderWidth: 2,
          borderColor: focused ? c.accent : c.control,
          borderRadius: radius.control,
          paddingHorizontal: 12,
          fontSize: 16,
          fontFamily: f.body,
          color: c.ink,
          backgroundColor: c.surface,
        }}
        {...input}
      />
      {hint && (
        <Words size="small" tone="muted">
          {hint}
        </Words>
      )}
    </View>
  );
}

export function Problem({ children }: { children: string | null }) {
  if (!children) return null;
  return (
    <Words bold tone="danger">
      {children}
    </Words>
  );
}

// The characters' colours on the website (src/features/profile/characters.tsx).
const characterColours: Record<Character, string> = {
  egg: "#2f9d74",
  chili: "#ffc83d",
  tea: "#ff9db0",
  fish: "#a9dcd3",
  chicken: "#f0654a",
  pot: "#cfd8f5",
};

/** An uploaded picture, a character's colour, or the first letter of the name. Show the name next to it. */
export function Avatar({ name, image, size = 44 }: { name: string; image: string | null; size?: number }) {
  const c = useColors();
  const { token } = useSession();
  const picture = parsePicture(image);
  const box = { width: size, height: size, borderRadius: size * 0.3 };
  if (picture?.kind === "upload" && token) {
    // The picture route needs the login, like the rest of the API.
    return <Image accessibilityIgnoresInvertColors source={{ uri: `${SERVER}/api/avatar/${picture.id}`, headers: { authorization: `Bearer ${token}` } }} style={[box, { backgroundColor: c.raised }]} />;
  }
  const character = picture?.kind === "character" ? picture.name : null;
  return (
    <View style={[box, { backgroundColor: character ? characterColours[character] : c.accent, alignItems: "center", justifyContent: "center" }]}>
      <Text style={{ color: character ? "#2e2823" : c.onAccent, fontSize: size * 0.45, fontFamily: "BalooDa2_800ExtraBold" }}>
        {[...name.trim()][0]?.toUpperCase() ?? "?"}
      </Text>
    </View>
  );
}

export function Loading() {
  const c = useColors();
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: c.page, padding: 32 }}>
      <ActivityIndicator size="large" color={c.accent} />
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: "row", alignItems: "center", gap: 12 }, style]}>{children}</View>;
}
