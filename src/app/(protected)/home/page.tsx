import Link from "next/link";
import { Heart, LockKeyhole, Trophy } from "lucide-react";
import { requireMembership } from "@/features/couple/require-membership";
import { AppShell } from "@/components/layout/app-shell";
import { createClient } from "@/lib/supabase/server";
import { InviteForm, EventForm } from "@/features/couple/forms";
import { signOut } from "@/features/couple/actions";

export default async function Page({searchParams}: {searchParams: Promise<{error?: string}>}) {
  const { user, coupleId } = await requireMembership();
  const db = await createClient();
  const [couple, members, events] = await Promise.all([
    db.from("couples").select("name,created_by").eq("id",coupleId).single(),
    db.from("couple_members").select("user_id,slot,profiles(nickname)").eq("couple_id",coupleId).order("slot"),
    db.from("events").select("id,season_year,name,reveal_at").eq("couple_id",coupleId).order("season_year",{ascending:false}),
  ]);
  if (couple.error || members.error || events.error) throw new Error("우리 공간의 정보를 읽지 못했습니다.");
  const owner = couple.data.created_by === user.id;
  const ready = members.data.length === 2;
  const nickname = (member: (typeof members.data)[number]) => {
    const profile = Array.isArray(member.profiles) ? member.profiles[0] : member.profiles;
    return profile?.nickname ?? "멤버";
  };
  const requestTime = new Date();
  const year = Number(new Intl.DateTimeFormat("en",{year:"numeric",timeZone:"Asia/Seoul"}).format(requestTime));
  const current = events.data.find(e => e.season_year === year);
  const {error} = await searchParams;
  return <AppShell>
    <div className="flex items-center justify-between"><h1 className="text-3xl font-bold">{couple.data.name}</h1><form action={signOut}><button className="text-xs text-muted underline">로그아웃</button></form></div>
    {error==="logout"&&<p role="alert" className="mt-3 text-sm text-danger">로그아웃을 완료하지 못했습니다. 다시 시도하세요.</p>}
    <section className="mt-6 rounded-2xl border border-gold bg-panel-raised p-5">
      <div className="flex items-center gap-2 text-gold"><Heart size={19}/><span className="text-sm font-medium">{ready?"커플 연결 완료":"커플 연결 대기 중"}</span></div>
      <div className="mt-5 flex items-center justify-around gap-3 text-center">
        {members.data.map(m=><div key={m.user_id} className="min-w-0 flex-1"><div className="mx-auto mb-2 grid size-12 place-items-center rounded-full border border-gold bg-midnight font-display text-xl text-champagne">{nickname(m).slice(0,1)}</div><p className="truncate text-sm">{nickname(m)} {m.user_id===user.id?"(나)":""}</p></div>)}
        {!ready&&<div className="flex-1 text-muted"><div className="mx-auto mb-2 grid size-12 place-items-center rounded-full border border-dashed border-muted">+</div><p className="text-sm">상대방</p></div>}
      </div>
    </section>
    {!ready && owner && <section className="mt-6 rounded-2xl border border-border bg-panel p-5"><h2 className="mb-2 text-lg font-bold">상대방 초대하기</h2><p className="mb-5 text-sm text-muted">상대방이 카카오로 로그인하고 코드를 입력하면 함께 할 수 있어요.</p><InviteForm/></section>}
    {ready && !current && owner && <section className="mt-6 rounded-2xl border border-border bg-panel p-5"><h2 className="mb-4 flex items-center gap-2 text-lg font-bold"><Trophy size={20} className="text-gold"/>올해의 시상식 만들기</h2><EventForm year={year}/></section>}
    {ready && !current && !owner && <p className="mt-6 rounded-xl border border-border p-4 text-sm text-muted">공간을 만든 멤버가 시상식 일정을 정하면 준비를 시작할 수 있어요.</p>}
    {events.data.map(event=>{
      const revealed = new Date(event.reveal_at).getTime() <= requestTime.getTime();
      return <section key={event.season_year} className="mt-6 rounded-2xl border border-border bg-panel p-5">
        <p className="text-xs tracking-widest text-gold">{event.season_year} · OUR AWARDS</p><h2 className="mt-2 text-2xl font-bold">{event.name}</h2>
        <p className="mt-2 text-sm text-muted">{new Intl.DateTimeFormat("ko-KR",{dateStyle:"full",timeStyle:"short",timeZone:"Asia/Seoul"}).format(new Date(event.reveal_at))}</p>
        <p className="mt-4 flex items-center gap-2 text-sm text-gold"><LockKeyhole size={16}/>{revealed?"공개 시각 도달":"공개 시각까지 답변 비공개"}</p>
        <Link href={`/awards?event=${event.id}`} className="mt-4 inline-block text-sm font-medium text-champagne">시상식 준비하기 →</Link><Link href={`/hall-of-fame?event=${event.id}`} className="ml-4 inline-block text-sm font-medium text-champagne">상장 만들기 →</Link>
      </section>;
    })}
  </AppShell>;
}
