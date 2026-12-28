import { createBrowserClient } from "@supabase/ssr";
import { getPublicSupabaseEnv } from "./env";
export function createClient() {
  const env = getPublicSupabaseEnv();
  if (!env) throw new Error("Supabase 공개 환경변수가 설정되지 않았습니다.");
  return createBrowserClient(env.url, env.key);
}
