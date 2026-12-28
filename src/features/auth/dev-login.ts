"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function devLogin(form:FormData) {
  // Explicit opt-in, Next dev only, local host only. No authentication bypass.
  const host=(await headers()).get("host");
  if(process.env.NODE_ENV!=="development"||process.env.ENABLE_DEV_LOGIN!=="true"||!host||!/^localhost:3000$|^127\.0\.0\.1:3000$/.test(host))redirect("/login");
  const role=form.get("role");
  if(role!=="master"&&role!=="partner")redirect("/login?error=dev");
  const email=role==="master"?process.env.DEV_MASTER_EMAIL:process.env.DEV_PARTNER_EMAIL;
  const password=role==="master"?process.env.DEV_MASTER_PASSWORD:process.env.DEV_PARTNER_PASSWORD;
  if(!email||!password)redirect("/login?error=dev");
  const db=await createClient();
  const {error}=await db.auth.signInWithPassword({email,password});
  if(error)redirect("/login?error=dev");
  redirect("/home");
}
