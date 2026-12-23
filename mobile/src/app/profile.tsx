import { useState } from "react";
import { Pressable, View } from "react-native";
import type { ApiUser } from "@/features/api/routes";
import type { MyMess } from "@/features/mess/service";
import { CHARACTER_LABELS, CHARACTERS, parsePicture, type Character } from "@/features/profile/picture";
import { Avatar, Button, Card, Field, Problem, Row, Screen, Words, problemText, useLoad } from "~/components/ui";
import { useLang } from "~/lib/lang";
import { useSession } from "~/lib/session";
import { radius, useColors } from "~/lib/theme";

type Me = { user: ApiUser; mess: MyMess | null };

export default function Profile() {
  const { t, lang, setLang } = useLang();
  const { call, logOut } = useSession();
  const c = useColors();
  const { data, error, reload } = useLoad<Me>("me");
  const [problem, setProblem] = useState<string | null>(null);
  if (!data) {
    return (
      <Screen edges={["bottom"]}>
        <Problem>{error}</Problem>
      </Screen>
    );
  }
  const { user } = data;
  const picture = parsePicture(user.image);
  const chosen = picture?.kind === "character" ? picture.name : null;

  async function choose(name: Character | null) {
    setProblem(null);
    try {
      await call("profile/character", { method: "POST", body: { character: name } });
      reload();
    } catch (e) {
      setProblem(problemText(e, t));
    }
  }

  return (
    <Screen edges={["bottom"]}>
      <Card>
        <Row>
          <Avatar name={user.name} image={user.image} size={72} />
          <View style={{ flex: 1 }}>
            <Words size="title">{user.name}</Words>
            <Words tone="muted">@{user.username}</Words>
          </View>
        </Row>
      </Card>

      <Card>
        <Words size="big" display>
          {t("Or pick a character")}
        </Words>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          {CHARACTERS.map((name) => (
            <Pressable
              key={name}
              accessibilityRole="button"
              accessibilityLabel={t(CHARACTER_LABELS[name])}
              accessibilityState={{ selected: chosen === name }}
              onPress={() => choose(chosen === name ? null : name)}
              style={{ width: "30%", flexGrow: 1, alignItems: "center", gap: 6, padding: 8, borderRadius: radius.control, borderWidth: 2, borderColor: chosen === name ? c.accent : c.line, backgroundColor: chosen === name ? c.peach : c.surface }}
            >
              <Avatar name={user.name} image={`character:${name}`} size={48} />
              <Words size="small" bold={chosen === name} style={{ textAlign: "center" }}>
                {t(CHARACTER_LABELS[name])}
              </Words>
            </Pressable>
          ))}
        </View>
        <Problem>{problem}</Problem>
      </Card>

      <Card>
        <Row style={{ justifyContent: "space-between" }}>
          <Words bold>{t("Language")}</Words>
          <Button small kind="quiet" label={lang === "bn" ? "English" : "বাংলা"} onPress={() => setLang(lang === "bn" ? "en" : "bn")} />
        </Row>
      </Card>

      <Button kind="quiet" label={t("Log out")} onPress={logOut} />
      <DeleteAccount email={user.email} inMess={!!data.mess} />
    </Screen>
  );
}

function DeleteAccount({ email, inMess }: { email: string; inMess: boolean }) {
  const { t } = useLang();
  const { deleteAccount } = useSession();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!open) return <Button kind="danger" label={t("Delete my account")} onPress={() => setOpen(true)} />;
  return (
    <Card>
      <Words size="title">{t("Delete your account?")}</Words>
      {inMess ? (
        <Words>{t("You're still in a mess. Leave it on the home page first, then come back here.")}</Words>
      ) : (
        <>
          <Words>{t("Your login, email, username, picture and reminders are deleted. This can't be undone.")}</Words>
          <Words>{t("If you lived in a mess, your name stays in its old months, so your messmates' hisab stays right.")}</Words>
          <Field label={t("Password")} value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" maxLength={128} />
          <Problem>{problem}</Problem>
          <Button
            kind="danger"
            label={busy ? t("Deleting…") : t("Delete my account")}
            busy={busy}
            disabled={!password}
            onPress={async () => {
              setBusy(true);
              setProblem(await deleteAccount(email, password));
              setBusy(false);
            }}
          />
        </>
      )}
      <Button kind="quiet" label={t("Cancel")} onPress={() => setOpen(false)} />
    </Card>
  );
}
