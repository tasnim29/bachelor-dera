import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FoodDoodles } from "@/components/art/food";
import { button } from "@/components/ui/button";
import { Loading } from "@/components/ui/loading";
import { LogoutButton } from "@/features/auth/logout-button";
import { requireUser } from "@/features/auth/session";
import { UsernameLine } from "@/features/auth/username-line";
import { Avatar } from "@/features/profile/avatar";
import { parsePicture } from "@/features/profile/picture";
import { PicturePicker } from "@/features/profile/picture-picker";

export const metadata: Metadata = { title: "Your profile" };

async function Profile() {
  const user = await requireUser();
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rise card relative isolate flex flex-col gap-5 overflow-hidden bg-linear-to-br from-hero to-hero-end p-5 text-on-hero sm:flex-row sm:items-center sm:p-8">
        <FoodDoodles id="profile-doodles" />
        <Avatar username={user.username} image={user.image} className="size-36 -rotate-3 rounded-card text-7xl shadow-lift transition-transform duration-500 ease-spring hover:rotate-3 hover:scale-105" />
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
          Profile picture
        </h2>
        <PicturePicker picture={parsePicture(user.image)} />
      </section>
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/" className={button.quiet}>
          Back
        </Link>
        <LogoutButton />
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
