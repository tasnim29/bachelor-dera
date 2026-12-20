import { db } from "@/db";
import { getUser } from "@/features/auth/session";
import { parsePicture } from "@/features/profile/picture";
import { getUpload } from "@/features/profile/service";

/** Uploaded profile pictures, for logged-in people only. */
export async function GET(_request: Request, { params }: RouteContext<"/api/avatar/[id]">) {
  if (!(await getUser())) return new Response(null, { status: 401 });
  const picture = parsePicture(`upload:${(await params).id}`);
  const image = picture?.kind === "upload" ? await getUpload(db, picture.id).catch(() => null) : null;
  if (!image) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(image.bytes), {
    headers: {
      "Content-Type": image.mimeType,
      // A new upload gets a new id, so this one never changes.
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
