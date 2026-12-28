import { LegalFooter } from "@/components/legal/legal-footer";
import { Brand } from "@/components/ui/brand";
import { KakaoButton } from "@/features/auth/kakao-button";
import { getPublicSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { devLogin } from "@/features/auth/dev-login";
export default async function Login({searchParams}: {searchParams: Promise<{error?: string}>}) {
  const configured = !!getPublicSupabaseEnv();
  if (configured) {
    const supabase = await createClient();
    const {data: {user}}=await supabase.auth.getUser();
    if (user) redirect("/home");
  }
  const {error} = await searchParams;
  return <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col px-6 pb-8 pt-18">
    <main className="flex flex-1 flex-col">
    <div className="flex flex-1 flex-col items-center justify-center pb-12">
      <p className="mb-9 text-xs tracking-[.25em] text-gold">THE ANNUAL CEREMONY</p>
      <Brand/>
      <p className="mt-9 text-center text-lg leading-relaxed text-ivory">한 해를 함께 돌아보고,<br/>서로에게 박수를 보내는 시간.</p>
    </div>
    {error && <p role="alert" className="mb-4 rounded-lg bg-panel p-3 text-sm text-danger">로그인에 실패했습니다. 다시 시도해 주세요.</p>}
    {!configured && <p className="mb-4 rounded-lg border border-border bg-panel p-3 text-sm text-muted">개발 모드: .env.local에 Supabase 프로젝트 URL과 공개 키를 설정하면 로그인 버튼이 활성화됩니다.</p>}
    <KakaoButton configured={configured}/>
    {configured && process.env.NODE_ENV==="development" && process.env.ENABLE_DEV_LOGIN==="true" && <section className="mt-5 rounded-xl border border-border bg-panel p-4"><p className="mb-3 text-xs text-muted">개발 전용 · 테스트 계정 로그인</p><form action={devLogin} className="grid grid-cols-2 gap-2"><button name="role" value="master" className="min-h-12 rounded-lg border border-gold text-sm text-champagne">MASTER</button><button name="role" value="partner" className="min-h-12 rounded-lg border border-border text-sm text-muted">TEST PARTNER</button></form></section>}
    {process.env.NODE_ENV === "development" && <Link href="/preview" className="mt-4 block rounded-xl border border-border py-3 text-center text-sm text-champagne">UI 미리보기 (샘플 데이터)</Link>}
    </main>
    <LegalFooter/>
  </div>;
}
