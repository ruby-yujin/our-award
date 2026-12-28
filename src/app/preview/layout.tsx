import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
export default function PreviewLayout({children}: {children:React.ReactNode}) {
  if (process.env.NODE_ENV !== "development") notFound();
  return <AppShell preview>{children}</AppShell>;
}
