import { NextResponse, type NextRequest } from "next/server";
import { getPublicSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/safe-next";
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const configured = process.env.APP_ORIGIN?.trim();
  const origin = configured ? new URL(configured).origin : url.origin;
  if (!code || !getPublicSupabaseEnv()) {
    return NextResponse.redirect(new URL("/login?error=callback", origin));
  }
  const supabase = await createClient();
  const {error} = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(new URL("/login?error=callback", origin));
  return NextResponse.redirect(new URL(safeNext(url.searchParams.get("next")), origin));
}
