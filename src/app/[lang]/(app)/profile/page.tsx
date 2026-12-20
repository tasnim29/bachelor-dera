import Link from "next/link";
import { Suspense } from "react";
import { FoodDoodles } from "@/components/art/food";
import { button } from "@/components/ui/button";
import { Loading } from "@/components/ui/loading";
import { DeleteAccountButton } from "@/features/auth/delete-account-button";
import { LogoutButton } from "@/features/auth/logout-button";
import { db } from "@/db";
import { getLogin, requireUser } from "@/features/auth/session";
import { UsernameLine } from "@/features/auth/username-line";
import { activeMembership } from "@/features/mess/service";
import { Avatar } from "@/features/profile/avatar";
import { parsePicture } from "@/features/profile/picture";
import { PicturePicker } from "@/features/profile/picture-picker";
import { publicKey } from "@/features/reminders/push";
import { ReminderPanel } from "@/features/reminders/reminder-panel";
import { getSettings } from "@/features/reminders/service";
import { getT, pageTitle } from "@/lib/i18n/server";

export const generateMetadata = pageTitle("Your profile");

async function Profile() {
  const t = await getT();
  const user = await requireUser();
  const [settings, login, membership] = await Promise.all([
    getSettings(db, user.id),
    getLogin(),
    activeMembership(db, user.id),
  ]);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rise card relative isolate flex flex-col gap-5 overflow-hidden bg-linear-to-br from-hero to-hero-end p-5 text-on-hero sm:flex-row sm:items-center sm:p-8">
        <FoodDoodles id="profile-doodles" />
        <Avatar name={user.name} image={user.image} className="size-36 -rotate-3 rounded-card text-7xl shadow-lift transition-transform duration-500 ease-spring hover:rotate-3 hover:scale-105" />
        <div className="min-w-0 flex-1">
          <h1 className="text-5xl leading-none font-extrabold break-words">{user.name}</h1>
          <UsernameLine username={user.username} />
        </div>
      </div>
      <section
        aria-labelledby="picture-title"
        style={{ "--i": 1 } as React.CSSProperties}
        className="rise card bg-surface p-5 sm:p-8"
      >
        <h2 id="picture-title" className="mb-4 text-2xl font-bold">
          {t("Profile picture")}
        </h2>
        <PicturePicker picture={parsePicture(user.image)} />
      </section>
      {publicKey && (
        <section
          id="reminders"
          aria-labelledby="reminders-title"
          style={{ "--i": 2 } as React.CSSProperties}
          className="rise card scroll-mt-24 bg-surface p-5 sm:p-8"
        >
          <h2 id="reminders-title" className="mb-2 text-2xl font-bold">
            {t("Reminders")}
          </h2>
          <ReminderPanel publicKey={publicKey} settings={settings} />
        </section>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/" className={button.quiet}>
          {t("Back")}
        </Link>
        <LogoutButton />
        {login && <DeleteAccountButton email={login.email} inMess={membership !== null} />}
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<Loading />}>
      <Profile />
    </Suspense>
  );
}
