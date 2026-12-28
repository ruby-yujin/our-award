import { redirect } from "next/navigation";
import { LegalFooter } from "@/components/legal/legal-footer";
import { Brand } from "@/components/ui/brand";
import { createClient } from "@/lib/supabase/server";
import { ProfileForm, CoupleForms } from "@/features/couple/forms";
import { signOut } from "@/features/couple/actions";

export default async function Onboarding() {
  const db = await createClient();
  const {data:{user},error} = await db.auth.getUser();
  if (error || !user) redirect("/login");
  const [profile, membership] = await Promise.all([
    db.from("profiles").select("nickname").eq("user_id",user.id).maybeSingle(),
    db.from("couple_members").select("couple_id").eq("user_id",user.id).maybeSingle(),
  ]);
  if (profile.error || membership.error) throw new Error("가입 정보를 조회하지 못했습니다.");
  if (membership.data) redirect("/home");
  const step = profile.data ? 2 : 1;
  return <div className="mx-auto flex min-h-dvh max-w-[430px] flex-col px-6 py-8">
    <main className="flex-1">
    <header className="flex items-center justify-between"><Brand small/><form action={signOut}><button className="text-xs text-muted underline">로그아웃</button></form></header>
    <div className="mt-14 flex gap-2" aria-label={`가입 단계 ${step}/2`}><div className="h-1 flex-1 rounded-full bg-gold"/><div className={`h-1 flex-1 rounded-full ${step===2?"bg-gold":"bg-border"}`}/></div>
    <p className="mt-6 text-xs tracking-widest text-gold">STEP {step} / 2</p>
    <h1 className="mt-3 text-3xl font-bold leading-tight">{step===1?"당신을 소개해 주세요":"우리의 공간 만들기"}</h1>
    <p className="mt-3 text-sm leading-relaxed text-muted">{step===1?"시상식에서 사용할 닉네임을 정해 주세요.":`${profile.data?.nickname}님, 둘만의 시상식에 오신 걸 환영해요.`}</p>
    <section className="mt-8 rounded-2xl border border-border bg-panel p-5">{step===1?<ProfileForm/>:<CoupleForms/>}</section>
    </main>
    <LegalFooter/>
  </div>;
}
