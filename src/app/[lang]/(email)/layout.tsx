import { AuthFrame } from "@/features/auth/auth-frame";

/** Pages opened from an email. They work whether or not this device is logged in. */
export default function EmailLayout({ children }: LayoutProps<"/[lang]">) {
  return <AuthFrame>{children}</AuthFrame>;
}
