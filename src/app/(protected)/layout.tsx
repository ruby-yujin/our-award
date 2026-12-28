import { redirect } from "next/navigation";
import { getPublicSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
export default async function ProtectedLayout({children}: {children:React.ReactNode}) {
  if (!getPublicSupabaseEnv()) redirect("/login");
  const supabase=await createClient();
  const {data:{user},error}=await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  return children;
}
