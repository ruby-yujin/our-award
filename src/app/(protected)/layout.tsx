import { redirect } from "next/navigation";
import { getPublicSupabaseEnv } from "@/lib/supabase/env";
import { getVerifiedUser } from "@/lib/supabase/verified-user";
export const dynamic = "force-dynamic";
export default async function ProtectedLayout({children}: {children:React.ReactNode}) {
  if (!getPublicSupabaseEnv()) redirect("/login");
  const {user}=await getVerifiedUser();
  if (!user) redirect("/login");
  return children;
}
