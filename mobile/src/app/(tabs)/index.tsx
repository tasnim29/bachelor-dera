import { Link } from "expo-router";
import { useState } from "react";
import { Alert, Platform, Pressable, View } from "react-native";
import type { ApiUser } from "@/features/api/routes";
import type { MessListing, MyMess } from "@/features/mess/service";
import { Avatar, Button, Card, Field, Hero, Problem, Row, Screen, Words, problemText, useLoad } from "~/components/ui";
import { useLang } from "~/lib/lang";
import { useSession } from "~/lib/session";
import { useColors } from "~/lib/theme";

type Me = { user: ApiUser; mess: MyMess | null; request: { id: string; messName: string } | null };

/** Asks before something that can't be undone. Browsers, used only for testing, have no alert with buttons. */
export function confirm(title: string, message: string, yes: string, no: string, action: () => void) {
  if (Platform.OS === "web") {
    if (globalThis.confirm?.(`${title}\n\n${message}`)) action();
    return;
  }
  Alert.alert(title, message, [
    { text: no, style: "cancel" },
    { text: yes, style: "destructive", onPress: action },
  ]);
}

export default function Home() {
  const { data, error, loading, reload } = useLoad<Me>("me");
  return (
    <Screen refreshing={loading} onRefresh={reload}>
      <TopBar user={data?.user ?? null} />
      <Problem>{error}</Problem>
      {data?.mess ? (
        <MessHome mess={data.mess} reload={reload} />
      ) : data?.request ? (
        <Waiting messName={data.request.messName} reload={reload} />
      ) : data ? (
        <FindMess reload={reload} />
      ) : null}
    </Screen>
  );
}

function TopBar({ user }: { user: ApiUser | null }) {
  const { lang, setLang } = useLang();
  return (
    <Row style={{ justifyContent: "space-between" }}>
      <Words size="big" display tone="accent">
        ব্যাচেলর ডেরা
      </Words>
      <Row>
        <Button small kind="quiet" label={lang === "bn" ? "English" : "বাংলা"} onPress={() => setLang(lang === "bn" ? "en" : "bn")} />
        {user && (
          <Link href="/profile" asChild>
            <Pressable accessibilityRole="button" accessibilityLabel={user.name} hitSlop={8}>
              <Avatar name={user.name} image={user.image} size={44} />
            </Pressable>
          </Link>
        )}
      </Row>
    </Row>
  );
}

function MessHome({ mess, reload }: { mess: MyMess; reload: () => void }) {
  const { t } = useLang();
  const { call } = useSession();
  const c = useColors();
  const [problem, setProblem] = useState<string | null>(null);
  const manager = mess.members.find((m) => m.role === "manager");
  const isManager = mess.role === "manager";
  const alone = mess.members.length === 1;

  const run = async (path: string, body?: unknown) => {
    setProblem(null);
    try {
      await call(path, { method: "POST", body });
    } catch (e) {
      setProblem(problemText(e, t));
    }
    reload();
  };

  return (
    <>
      <Hero>
        <Words size="huge" tone="onHero">
          {mess.name}
        </Words>
        <Words bold tone="onHero">
          {[
            t(alone ? "{count} member" : "{count} members", { count: mess.members.length }),
            manager && (manager.isYou ? t("managed by you") : t("managed by {name}", { name: manager.name })),
          ]
            .filter(Boolean)
            .join(", ")}
        </Words>
      </Hero>

      {mess.requests.length > 0 && (
        <Card tint={c.leaf}>
          <Words size="big" display>
            {mess.requests.length === 1 ? t("Someone's at the door") : t("{count} people are at the door", { count: mess.requests.length })}
          </Words>
          {mess.requests.map((r) => (
            <View key={r.id} style={{ gap: 8 }}>
              <Row>
                <Avatar name={r.name} image={r.image} />
                <Words bold style={{ flex: 1 }}>
                  {t("{name} wants to join", { name: r.name })}
                </Words>
              </Row>
              <Row>
                <View style={{ flex: 1 }}>
                  <Button small label={t("Accept")} onPress={() => run("requests/answer", { requestId: r.id, accept: true })} />
                </View>
                <View style={{ flex: 1 }}>
                  <Button small kind="quiet" label={t("Decline")} onPress={() => run("requests/answer", { requestId: r.id, accept: false })} />
                </View>
              </Row>
            </View>
          ))}
        </Card>
      )}

      <Problem>{problem}</Problem>
      <Words size="title">{alone ? t("Only you so far") : t("Messmates")}</Words>
      {alone && <Words tone="muted">{t("Ask your messmates to sign up and tap Join next to {name}. You'll accept them here.", { name: mess.name })}</Words>}
      {mess.members.map((m, i) => (
        <Card key={m.id} tint={[c.peach, c.leaf, c.lemon][i % 3]}>
          <Row>
            <Avatar name={m.name} image={m.image} size={56} />
            <View style={{ flex: 1 }}>
              <Words bold size="big">
                {m.isYou ? `${m.name} (${t("you")})` : m.name}
              </Words>
              {m.role === "manager" && (
                <Words size="small" bold tone="accent">
                  {t("Manager")}
                </Words>
              )}
            </View>
          </Row>
          {m.isYou ? (
            <Button
              small
              kind="quiet"
              label={t("Leave mess")}
              onPress={() =>
                !alone && m.role === "manager"
                  ? setProblem(t("You're the manager. Make someone else the manager first, then you can leave."))
                  : confirm(
                      alone ? t("Close this mess?") : t("Leave this mess?"),
                      alone ? t("Nobody else is here, so this mess closes and nobody can open it again.") : t("Today is your last day here, and today's meals still count."),
                      t("Leave mess"),
                      t("Cancel"),
                      () => run("leave"),
                    )
              }
            />
          ) : (
            isManager && (
              <Row>
                <View style={{ flex: 1 }}>
                  <Button
                    small
                    kind="quiet"
                    label={t("Make manager")}
                    onPress={() =>
                      confirm(
                        t("Make {name} the manager?", { name: m.name }),
                        t("You'll become a normal member. Only {name} can make you the manager again.", { name: m.name }),
                        t("Make manager"),
                        t("Cancel"),
                        () => run("members/manager", { membershipId: m.id }),
                      )
                    }
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Button
                    small
                    kind="danger"
                    label={t("Remove")}
                    onPress={() =>
                      confirm(
                        t("Remove {name} from the mess?", { name: m.name }),
                        `${t("Their meals stop after the last day.")} ${t("They can't open this mess any more.")}`,
                        t("Remove"),
                        t("Cancel"),
                        () => run("members/remove", { membershipId: m.id, lastDay: today() }),
                      )
                    }
                  />
                </View>
              </Row>
            )
          )}
        </Card>
      ))}
    </>
  );
}

/** Today in Bangladesh, where every mess is. */
export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date());

function Waiting({ messName, reload }: { messName: string; reload: () => void }) {
  const { t } = useLang();
  const { call } = useSession();
  return (
    <Card>
      <Words size="title">{t("Waiting for {mess}", { mess: messName })}</Words>
      <Words tone="muted">{t("The manager needs to accept you. This page opens your mess by itself.")}</Words>
      <Button kind="quiet" label={t("Cancel request")} onPress={() => call("join", { method: "DELETE" }).finally(reload)} />
    </Card>
  );
}

function FindMess({ reload }: { reload: () => void }) {
  const { t } = useLang();
  const { call } = useSession();
  const [search, setSearch] = useState("");
  const list = useLoad<{ messes: MessListing[] }>(`messes?q=${encodeURIComponent(search)}`);
  const [name, setName] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (path: string, body: unknown) => {
    setBusy(true);
    setProblem(null);
    try {
      await call(path, { method: "POST", body });
      reload();
    } catch (e) {
      setProblem(problemText(e, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Hero>
        <Words size="title" tone="onHero">
          {t("Find your mess")}
        </Words>
        <Words tone="onHero">{t("Tap Join, and the manager lets you in.")}</Words>
      </Hero>
      <Field label={t("Search by name")} value={search} onChangeText={setSearch} autoCorrect={false} />
      <Problem>{problem}</Problem>
      {list.data?.messes.length === 0 && (
        <Words tone="muted">{search ? t("No mess is called “{name}”.", { name: search }) : t("No messes yet. Create the first one.")}</Words>
      )}
      {list.data?.messes.map((m) => (
        <Card key={m.id}>
          <Row>
            <View style={{ flex: 1 }}>
              <Words bold size="big">
                {m.name}
              </Words>
              <Words size="small" tone="muted">
                {`@${m.manager} · ${t(m.members === 1 ? "{count} member" : "{count} members", { count: m.members })}`}
              </Words>
            </View>
            <Button small label={t("Join")} busy={busy} onPress={() => run("join", { messId: m.id })} />
          </Row>
        </Card>
      ))}
      <Card>
        <Words size="big" display>
          {t("Not in the list? Create your mess")}
        </Words>
        <Field label={t("Mess name")} hint={t("You'll be its manager and accept the others.")} value={name} onChangeText={setName} maxLength={40} />
        <Button label={t("Create mess")} busy={busy} disabled={name.trim().length < 2} onPress={() => run("messes", { name })} />
      </Card>
    </>
  );
}
