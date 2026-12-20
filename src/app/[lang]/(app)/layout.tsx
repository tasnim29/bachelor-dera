import { AppShell } from "@/components/app/app-shell";

export default function AppLayout({ children }: LayoutProps<"/[lang]">) {
  return <AppShell>{children}</AppShell>;
}
