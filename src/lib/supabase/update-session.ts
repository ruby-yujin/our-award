import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getPublicSupabaseEnv } from "./env";
export async function updateSession(request: NextRequest) {
  const env = getPublicSupabaseEnv();
  if (!env || request.cookies.getAll().length===0) return NextResponse.next({request});
  let response = NextResponse.next({request});
  const client = createServerClient(env.url, env.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (items, headers) => {
        items.forEach(({name, value}) => request.cookies.set(name, value));
        const previous=response;
        response = NextResponse.next({request});
        previous.cookies.getAll().forEach(cookie=>response.cookies.set(cookie));
        for(const name of ["Cache-Control","Expires","Pragma"]){const value=previous.headers.get(name);if(value)response.headers.set(name,value);}
        Object.entries(headers).forEach(([name,value])=>response.headers.set(name,value));
        items.forEach(({name, value, options}) => response.cookies.set(name, value, options));
      },
    },
  });
  // Verify signed claims and refresh expired sessions. Asymmetric projects can
  // reuse cached JWKS; symmetric projects fall back to Auth network validation.
  // Pages and APIs still authorize independently with getUser + database RLS.
  await client.auth.getClaims();
  return response;
}
