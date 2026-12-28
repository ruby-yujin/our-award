import Link from "next/link";
import Image from "next/image";
import { LockKeyhole, Trophy } from "lucide-react";
import { requireMembership } from "@/features/couple/require-membership";
import { AppShell } from "@/components/layout/app-shell";
import { createClient } from "@/lib/supabase/server";
import { awardCategories } from "@/features/awards/categories";
import { AwardForm } from "@/features/awards/award-form";

export default async function Page({searchParams}:{searchParams:Promise<{event?:string}>}) {
  const {user,coupleId}=await requireMembership();
  const db=await createClient();
  const {data:events,error}=await db.from("events").select("id,season_year,name,reveal_at").eq("couple_id",coupleId).order("season_year",{ascending:false});
  if(error) throw new Error("시상식을 조회하지 못했습니다.");
  const selected=(await searchParams).event;
  const event=events.find(e=>e.id===selected)??events[0];
  if(!event)return <AppShell><h1 className="text-3xl font-bold">시상식</h1><div className="mt-6 rounded-2xl border border-border bg-panel p-5"><Trophy className="text-gold"/><p className="mt-3">먼저 커플을 연결하고 시상식을 만들어 주세요.</p><Link href="/home" className="mt-4 inline-block text-gold">홈으로 이동 →</Link></div></AppShell>;
  const [progress,submissions]=await Promise.all([
    db.rpc("event_progress",{p_event_id:event.id}),
    db.from("award_submissions").select("id,author_id,category_key,state,award_entries(id,rank,title,reason,image_ready,updated_at)").eq("event_id",event.id),
  ]);
  if(progress.error||submissions.error||!progress.data?.[0])throw new Error("시상식 답변을 조회하지 못했습니다.");
  const stats=progress.data[0];
  const revealed=new Date(stats.reveal_at).getTime()<=new Date(stats.server_now).getTime();
  // RLS excludes all partner submissions before reveal, and partner drafts even afterwards.
  const own=submissions.data.filter(s=>s.author_id===user.id);
  const partner=revealed?submissions.data.filter(s=>s.author_id!==user.id&&s.state==="submitted"):[];
  return <AppShell>
    <p className="text-xs tracking-widest text-gold">{event.season_year} OUR AWARDS</p>
    <h1 className="mt-2 text-3xl font-bold">시상식</h1>
    {events.length>1&&<nav aria-label="시상식 연도" className="mt-4 flex flex-wrap gap-2">{events.map(e=><Link key={e.id} aria-current={e.id===event.id?"page":undefined} href={`/awards?event=${e.id}`} className={`rounded-lg border px-3 py-2 text-sm ${e.id===event.id?"border-gold text-gold":"border-border text-muted"}`}>{e.season_year}</Link>)}</nav>}
    <section className="mt-6 rounded-2xl border border-gold bg-panel-raised p-5">
      <p className="flex items-center gap-2 text-sm text-gold"><LockKeyhole size={16}/>{revealed?"답변 공개 · 수정 마감":"공개 시각까지 비공개"}</p>
      <p className="mt-2 text-sm text-muted">{new Intl.DateTimeFormat("ko-KR",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Seoul"}).format(new Date(event.reveal_at))}</p>
      <div className="mt-5 grid grid-cols-2 gap-5">{[{label:"나의 제출",n:stats.own_done},{label:"상대방 제출",n:stats.partner_done}].map(v=><div key={v.label}><p className="flex justify-between text-sm"><span>{v.label}</span><span className="text-gold">{v.n}/4</span></p><progress className="mt-2 h-2 w-full accent-gold" value={v.n} max={4}/></div>)}</div>
    </section>
    {!revealed?<><h2 className="mt-7 mb-3 text-lg font-semibold">나의 TOP 3</h2><p className="mb-4 text-sm text-muted">각 부문의 세 가지 기억을 기록하세요. 임시저장 후 다시 작성할 수 있어요.</p><div className="space-y-3">{awardCategories.map(category=>{
      const submission=own.find(s=>s.category_key===category.key);
      const entries=[1,2,3].map(rank=>{const entry=submission?.award_entries.find(e=>e.rank===rank);return {title:entry?.title??"",reason:entry?.reason??"",imageUrl:entry?.image_ready?`/api/award-image/${entry.id}?v=${encodeURIComponent(entry.updated_at)}`:undefined};});
      return <AwardForm key={`${event.id}-${category.key}`} eventId={event.id} category={category.key} title={category.title} description={category.description} submitted={submission?.state==="submitted"} entries={entries}/>;
    })}</div></>:<><h2 className="mt-7 mb-4 text-lg font-semibold">우리의 시상식 결과</h2><div className="space-y-4">{awardCategories.map(category=><section key={category.key} className="rounded-xl border border-border bg-panel p-5"><h3 className="font-semibold text-champagne">{category.title}</h3>{[{label:"나의 최종 답변",s:own.find(s=>s.category_key===category.key&&s.state==="submitted")},{label:"상대방 최종 답변",s:partner.find(s=>s.category_key===category.key)}].map(({label,s})=><div key={label} className="mt-4"><p className="text-xs font-semibold text-gold">{label}</p>{s?<ol className="mt-2 space-y-3">{[...s.award_entries].sort((a,b)=>a.rank-b.rank).map(e=><li key={e.rank}>{e.image_ready&&<Image src={`/api/award-image/${e.id}?v=${encodeURIComponent(e.updated_at)}`} alt={`TOP ${e.rank} 사진`} width={640} height={360} unoptimized className="mb-2 w-full rounded-lg object-contain"/>}<p className="font-medium">{e.rank}. {e.title}</p><p className="mt-1 break-words whitespace-pre-wrap text-sm text-muted">{e.reason}</p></li>)}</ol>:<p className="mt-2 text-sm text-muted">제출한 답변이 없습니다.</p>}</div>)}</section>)}</div></>}
    <Link href={`/hall-of-fame?event=${event.id}`} className="mt-5 block rounded-xl border border-gold p-3 text-center text-sm text-champagne">명예의 전당 · 상장 만들기 →</Link>
    <Link href={`/awards?event=${event.id}`} className="mt-5 inline-block text-sm text-muted">새로고침하여 공개 상태 확인</Link>
  </AppShell>;
}
