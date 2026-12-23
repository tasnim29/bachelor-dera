import { Link } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { Button, Field, Hero, Problem, Screen, Words } from "~/components/ui";
import { useLang } from "~/lib/lang";
import { useSession } from "~/lib/session";

export default function Login() {
  const { t, lang, setLang } = useLang();
  const { logIn } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setProblem(await logIn(email, password));
    setBusy(false);
  }

  return (
    <Screen>
      <View style={{ alignItems: "flex-end" }}>
        <Button small kind="quiet" label={lang === "bn" ? "English" : "বাংলা"} onPress={() => setLang(lang === "bn" ? "en" : "bn")} />
      </View>
      <Hero>
        <Words size="title" tone="onHero">
          ব্যাচেলর ডেরা
        </Words>
        <Words tone="onHero">মেসের সবকিছু, এক জায়গায়।</Words>
      </Hero>
      <Words size="title">{t("Log in")}</Words>
      <Field label={t("Email")} value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" />
      <Field label={t("Password")} value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" textContentType="password" onSubmitEditing={submit} />
      <Problem>{problem}</Problem>
      <Button label={t("Log in")} onPress={submit} busy={busy} disabled={!email || !password} />
      <Link href="/signup" replace style={{ alignSelf: "center", padding: 12 }}>
        <Words bold tone="accent">
          {`${t("New here?")} ${t("Create an account")}`}
        </Words>
      </Link>
    </Screen>
  );
}
