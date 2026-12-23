import { Link } from "expo-router";
import { useState } from "react";
import { parseUsername, USERNAME_RULE } from "@/features/auth/username";
import { Button, Field, Problem, Screen, Words } from "~/components/ui";
import { useLang } from "~/lib/lang";
import { useSession } from "~/lib/session";

export default function SignUp() {
  const { t } = useLang();
  const { signUp } = useSession();
  const [details, setDetails] = useState({ name: "", username: "", email: "", password: "" });
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (key: keyof typeof details) => (value: string) => setDetails((d) => ({ ...d, [key]: value }));

  async function submit() {
    const username = parseUsername(details.username);
    if (!username) return setProblem(t(USERNAME_RULE));
    setBusy(true);
    setProblem(await signUp({ ...details, name: details.name.trim(), username }));
    setBusy(false);
  }

  return (
    <Screen>
      <Words size="title">{t("Create an account")}</Words>
      <Field label={t("Your name")} value={details.name} onChangeText={set("name")} autoComplete="name" textContentType="name" />
      <Field label={t("Username")} hint={t(USERNAME_RULE)} value={details.username} onChangeText={set("username")} autoCapitalize="none" autoCorrect={false} />
      <Field label={t("Email")} value={details.email} onChangeText={set("email")} autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" />
      <Field label={t("Password")} hint={t("At least 8 characters")} value={details.password} onChangeText={set("password")} secureTextEntry autoComplete="new-password" textContentType="newPassword" />
      <Problem>{problem}</Problem>
      <Button label={t("Create an account")} onPress={submit} busy={busy} disabled={!details.name.trim() || !details.email || details.password.length < 8} />
      <Link href="/login" replace style={{ alignSelf: "center", padding: 12 }}>
        <Words bold tone="accent">
          {`${t("Already have one?")} ${t("Log in")}`}
        </Words>
      </Link>
    </Screen>
  );
}
