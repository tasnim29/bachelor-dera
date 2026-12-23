import * as ImagePicker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { useState } from "react";
import { Pressable, Switch, View } from "react-native";
import type { Settings } from "@/features/reminders/service";
import type { ApiUser } from "@/features/api/routes";
import type { MyMess } from "@/features/mess/service";
import { CHARACTER_LABELS, CHARACTERS, parsePicture, type Character } from "@/features/profile/picture";
import { Avatar, Button, Card, Field, Problem, Row, Screen, Words, problemText, useLoad } from "~/components/ui";
import { useLang } from "~/lib/lang";
import { allowReminders, testReminder } from "~/lib/reminders";
import { useResync } from "~/lib/use-resync";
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

      <Picture hasUpload={picture?.kind === "upload"} onSaved={reload} />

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

      <Reminders />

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

const SIZE = 512;

/** Uploads a photo, cropped to a small square, or a GIF as it is. Redrawing a photo also drops hidden details such as its location. */
function Picture({ hasUpload, onSaved }: { hasUpload: boolean; onSaved: () => void }) {
  const { t } = useLang();
  const { call } = useSession();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function send(picture: string | null) {
    setBusy(true);
    setProblem(null);
    try {
      await call(picture ? "profile/picture" : "profile/character", { method: "POST", body: picture ? { picture } : { character: null } });
      onSaved();
    } catch (e) {
      setProblem(problemText(e, t));
    } finally {
      setBusy(false);
    }
  }

  async function choose() {
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], base64: true, quality: 1 });
    const photo = picked.canceled ? null : picked.assets[0];
    if (!photo) return;
    if (photo.mimeType === "image/gif") {
      if (!photo.base64) return setProblem(t("Couldn't open that file. Use a GIF, JPG, PNG or WebP."));
      if (photo.base64.length * 0.75 > 2 * 1024 * 1024) return setProblem(t("That GIF is too big. Choose one under 2 MB."));
      return send(photo.base64);
    }
    try {
      const side = Math.min(photo.width, photo.height);
      const context = ImageManipulator.manipulate(photo.uri)
        .crop({ originX: (photo.width - side) / 2, originY: (photo.height - side) / 2, width: side, height: side })
        .resize({ width: Math.min(side, SIZE), height: Math.min(side, SIZE) });
      const image = await context.renderAsync();
      const saved = await image.saveAsync({ format: SaveFormat.WEBP, compress: 0.85, base64: true });
      if (!saved.base64) throw new Error("no picture");
      await send(saved.base64);
    } catch {
      setProblem(t("Couldn't open that file. Use a GIF, JPG, PNG or WebP."));
    }
  }

  return (
    <Card>
      <Words size="big" display>
        {t("Profile picture")}
      </Words>
      <Button label={busy ? t("Saving…") : t("Upload a GIF or photo")} busy={busy} onPress={choose} />
      {hasUpload && <Button kind="quiet" label={t("Remove picture")} onPress={() => send(null)} />}
      <Words size="small" tone="muted">
        {t("GIFs can be up to 2 MB.")}
      </Words>
      <Problem>{problem}</Problem>
    </Card>
  );
}

function Reminders() {
  const { t } = useLang();
  const { call } = useSession();
  const resync = useResync();
  const c = useColors();
  const { data, reload } = useLoad<Settings>("reminders");
  const [problem, setProblem] = useState<string | null>(null);
  const choices = [
    { key: "meals", title: t("Meals"), text: t("10 in the morning for lunch, 7 in the evening for dinner") },
    { key: "bazar", title: t("My bazar day"), text: t("7 the evening before, and 8 that morning") },
  ] as const;

  async function change(key: keyof Settings, on: boolean) {
    setProblem(null);
    try {
      if (on && !(await allowReminders(true))) return setProblem(t("Turn on reminders"));
      await call("reminders", { method: "POST", body: { [key]: on } });
      reload();
      resync();
    } catch {
      setProblem(t("That didn't save. Try again."));
    }
  }

  return (
    <Card>
      <Words size="big" display>
        {t("Remind me about")}
      </Words>
      {choices.map(({ key, title, text }) => (
        <Row key={key}>
          <View style={{ flex: 1 }}>
            <Words bold>{title}</Words>
            <Words size="small" tone="muted">
              {text}
            </Words>
          </View>
          <Switch
            accessibilityLabel={title}
            value={data?.[key] ?? true}
            onValueChange={(on) => change(key, on)}
            trackColor={{ true: c.accent, false: c.line }}
            thumbColor={c.surface}
          />
        </Row>
      ))}
      <Button
        small
        kind="quiet"
        label={t("Send a test")}
        onPress={async () => setProblem((await testReminder(t("Reminders are working"), t("This is how they look and sound."))) ? null : t("The test didn't go through. Turn reminders off and on again."))}
      />
      <Problem>{problem}</Problem>
      <Words size="small" tone="muted">
        {t("A reminder never changes anything. Your meals count unless you cancel them.")}
      </Words>
    </Card>
  );
}
