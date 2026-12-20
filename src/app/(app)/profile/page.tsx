import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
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
    <div className="rise max-w-3xl space-y-10">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <Avatar username={user.username} image={user.image} className="size-32 text-6xl" />
        <div className="min-w-0 flex-1">
          <h1 className="text-4xl leading-tight font-semibold tracking-tight break-words">{user.name}</h1>
          <UsernameLine username={user.username} />
        </div>
      </div>
      <section aria-labelledby="picture-title">
        <h2 id="picture-title" className="mb-4 text-xl font-semibold">
          Profile picture
        </h2>
        <PicturePicker picture={parsePicture(user.image)} />
      </section>
      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-6">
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
