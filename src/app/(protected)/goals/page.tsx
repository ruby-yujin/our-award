import Link from "next/link";
import { Flag,Heart,LockKeyhole,Mail,Target,Trophy } from "lucide-react";
import { requireCoupleContext } from "@/features/couple/require-membership";
import { AppShell } from "@/components/layout/app-shell";
import { GoalCreate,GoalCard } from "@/features/goals/goal-forms";
import { LetterForm } from "@/features/goals/letter-form";
import { NewYearAwardForm,NewYearAwardCard } from "@/features/goals/new-year-award-form";
import type { NewYearAward } from "@/features/goals/new-year-award-model";
import { goalProgress,type Goal,type Letter } from "@/features/goals/model";

function Progress({goals,label}:{goals:Goal[];label:string}){
  const p=goalProgress(goals);
  return <div className="rounded-xl border border-border bg-panel p-4"><p className="text-xs text-muted">{label}</p><p className="mt-2 font-display text-2xl text-champagne">{p.completed}<span className="text-sm text-muted"> / {p.total}</span></p><progress aria-label={label+" 달성률"} className="mt-2 h-2 w-full accent-gold" max={100} value={p.percent}/></div>;
}

export default async function Page({searchParams}:{searchParams:Promise<{event?:string}>}){
  const {user,db,events,members}=await requireCoupleContext();
  const selected=(await searchParams).event;
  const event=events.find(e=>e.id===selected)??events[0];
  if(!event)return <AppShell><h1 className="text-3xl font-bold">새해 목표</h1><div className="mt-6 rounded-xl border border-border bg-panel p-5"><Flag className="text-gold"/><p className="mt-3">먼저 홈에서 시상식을 준비해 주세요.</p><Link href="/home" className="mt-3 inline-block text-gold">홈으로 이동 →</Link></div></AppShell>;
  const [progress,result,awardResult]=await Promise.all([
    db.rpc("event_progress",{p_event_id:event.id}),
    db.from("events").select("goals(id,author_id,kind,title,target_date,completed_at,created_at),new_year_letters(id,author_id,body,state,updated_at)").eq("id",event.id).single(),
    db.from("new_year_awards").select("id,author_id,title,recipient,speech,image_path,state,updated_at").eq("event_id",event.id),
  ]);
  if(progress.error||!progress.data?.[0])throw Error("시상식 정보를 읽지 못했습니다.");
  if(result.error){
    if(["PGRST200","PGRST205","42P01"].includes(result.error.code))return <AppShell><h1 className="text-3xl font-bold">새해 목표</h1><p className="mt-5 rounded-xl border border-border p-4 text-muted">새해 목표 기능을 준비 중입니다. P3 DB 마이그레이션을 적용한 후 다시 방문해 주세요.</p></AppShell>;
    throw Error("새해 목표를 읽지 못했습니다.");
  }
  const stats=progress.data[0];
  const revealed=new Date(stats.server_now)>=new Date(stats.reveal_at);
  const year=event.season_year+1;
  const goals=(result.data.goals as Goal[]).slice().sort((a,b)=>Number(!!a.completed_at)-Number(!!b.completed_at)||a.created_at.localeCompare(b.created_at));
  const shared=goals.filter(g=>g.kind==="shared"),mine=goals.filter(g=>g.kind==="personal"&&g.author_id===user.id);
  const partner=members.find(m=>m.user_id!==user.id);
  const theirs=revealed?goals.filter(g=>g.kind==="personal"&&g.author_id!==user.id):[];
  const letters=result.data.new_year_letters as Letter[];
  const ownLetter=letters.find(l=>l.author_id===user.id);
  const received=revealed?letters.find(l=>l.author_id!==user.id&&l.state==="submitted"):undefined;
  const nickname=(id?:string)=>{const p=members.find(m=>m.user_id===id)?.profiles;return (Array.isArray(p)?p[0]:p)?.nickname??"상대방";};
  const partnerName=nickname(partner?.user_id);
  const awards=(awardResult.data??[]) as NewYearAward[];
  const ownAward=awards.find(a=>a.author_id===user.id);
  const partnerAward=revealed?awards.find(a=>a.author_id!==user.id&&a.state==="submitted"):undefined;
  const cards=(items:Goal[])=>items.map(g=><GoalCard key={g.id} goal={g} eventId={event.id} userId={user.id} year={year} authorName={g.author_id===user.id?"나":nickname(g.author_id)}/>);
  return <AppShell>
    <p className="text-xs tracking-[.2em] text-gold">{year} · OUR NEW YEAR</p><h1 className="mt-2 text-3xl font-bold">새해 목표</h1><p className="mt-2 text-sm text-muted">함께 그리고 각자 이루고 싶은 내일을 기록해요.</p>
    {events.length>1&&<nav aria-label="목표 연도" className="mt-4 flex flex-wrap gap-2">{events.map(e=><Link key={e.id} href={`/goals?event=${e.id}`} aria-current={e.id===event.id?"page":undefined} className={`rounded-lg border px-3 py-2 text-sm ${e.id===event.id?"border-gold text-gold":"border-border text-muted"}`}>{e.season_year+1}년</Link>)}</nav>}
    <section className="mt-6 space-y-3">
      <h2 className="flex items-center gap-2 text-lg font-semibold"><Trophy size={20} className="text-gold"/>새해 상장</h2>
      {awardResult.error?<p className="rounded-xl border border-border p-4 text-sm text-muted">새해 상장 정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>:<>
        {!revealed?<NewYearAwardForm key={event.id} eventId={event.id} award={ownAward}/>:ownAward?<NewYearAwardCard award={ownAward} label="내가 만든 상장"/>:<p className="rounded-xl border border-border p-4 text-sm text-muted">작성한 상장이 없어요.</p>}
        {revealed?partnerAward?<NewYearAwardCard award={partnerAward} label={partnerName+"의 상장"}/>:<p className="rounded-xl border border-border p-4 text-sm text-muted">상대방이 제출한 상장이 없어요.</p>:<p className="flex items-center gap-2 rounded-xl border border-dashed border-border p-4 text-sm text-muted"><LockKeyhole size={16} className="shrink-0 text-gold"/>상대방 상장은 공개 시각까지 비밀이에요.</p>}
      </>}
    </section>
    <div className="mt-6 grid grid-cols-2 gap-3"><Progress goals={shared} label="우리의 달성률"/><Progress goals={mine} label="나의 달성률"/></div>
    <section className="mt-7"><h2 className="mb-1 flex items-center gap-2 text-lg font-semibold"><Heart size={20} className="text-gold"/>우리의 공동 목표</h2><p className="mb-3 text-xs text-muted">두 사람이 함께 기록하고 완료할 수 있어요.</p><div className="space-y-2">{shared.length?cards(shared):<p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted">우리의 첫 번째 목표를 등록해 보세요.</p>}</div><GoalCreate key={event.id+"shared"} eventId={event.id} kind="shared" year={year} limit={shared.length>=30}/></section>
    <section className="mt-7"><h2 className="mb-1 flex items-center gap-2 text-lg font-semibold"><Target size={20} className="text-gold"/>나의 개인 목표</h2><p className="mb-3 text-xs text-muted">공개 시각 전까지 비공개, 이후 상대에게 공유돼요.</p><div className="space-y-2">{mine.length?cards(mine):<p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted">내년의 나에게 약속을 만들어 보세요.</p>}</div><GoalCreate key={event.id+"personal"} eventId={event.id} kind="personal" year={year} limit={mine.length>=30}/></section>
    <section className="mt-7"><h2 className="mb-3 text-lg font-semibold">{partnerName}의 개인 목표</h2>{revealed?<div className="space-y-2">{theirs.length?cards(theirs):<p className="rounded-xl border border-border p-4 text-sm text-muted">등록된 개인 목표가 없어요.</p>}</div>:<div className="flex items-center gap-3 rounded-xl border border-dashed border-border p-4 text-sm text-muted"><LockKeyhole className="shrink-0 text-gold" size={19}/> 시상식 공개 시각까지 비밀이에요.</div>}</section>
    <section className="mt-8 space-y-4"><h2 className="flex items-center gap-2 text-lg font-semibold"><Mail size={20} className="text-gold"/>새해에 전하는 편지</h2>
    {!revealed&&partner?<LetterForm key={event.id} eventId={event.id} letter={ownLetter} partnerName={partnerName}/>:<div className="rounded-xl border border-border bg-panel p-4"><h3 className="font-semibold text-champagne">내가 쓴 편지</h3><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted">{ownLetter?.body||"작성한 편지가 없어요."}</p>{ownLetter?.state==="draft"&&<p className="mt-2 text-xs text-gold">미제출 편지 · 상대에게 공개되지 않아요.</p>}{revealed&&<p className="mt-2 text-xs text-muted">편지 작성 마감</p>}</div>}
    <div className="rounded-xl border border-border bg-panel p-4"><h3 className="font-semibold text-champagne">받은 편지</h3>{revealed?<p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed">{received?.body??"아직 받은 편지가 없어요."}</p>:<p className="mt-3 flex items-center gap-2 text-sm text-muted"><LockKeyhole size={17} className="text-gold"/>공개 시각에 열어볼 수 있어요.</p>}</div>
    </section>
    <Link href={`/goals?event=${event.id}`} className="mt-5 inline-block text-sm text-muted">공개 상태 다시 확인</Link>
  </AppShell>;
}
