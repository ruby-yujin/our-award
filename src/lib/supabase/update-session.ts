import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getPublicSupabaseEnv } from "./env";
export async function updateSession(request: NextRequest) {
  const env = getPublicSupabaseEnv();
  if (!env) return NextResponse.next({request});
  let response = NextResponse.next({request});
  const client = createServerClient(env.url, env.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (items) => {
        items.forEach(({name, value}) => request.cookies.set(name, value));
        response = NextResponse.next({request});
        items.forEach(({name, value, options}) => response.cookies.set(name, value, options));
      },
    },
  });
  // Verify the authenticated session against Supabase, not an unverified cookie.
  await client.auth.getUser();
  return response;
}
