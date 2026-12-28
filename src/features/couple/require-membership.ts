import "server-only";
import { redirect } from "next/navigation";
import { getPublicSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
export async function requireMembership() {
  if (!getPublicSupabaseEnv()) redirect("/login");
  const db=await createClient();
  const {data:{user},error:authError}=await db.auth.getUser();
  if (authError || !user) redirect("/login");
  const {data,error}=await db.from("couple_members").select("couple_id").eq("user_id",user.id).maybeSingle();
  if (error) throw new Error("커플 연결 정보를 조회하지 못했습니다.");
  if (!data) redirect("/onboarding");
  return {user,coupleId:data.couple_id as string};
}
