import Link from "next/link";
import { Flag,LockKeyhole,Mail } from "lucide-react";
import { requireCoupleContext } from "@/features/couple/require-membership";
import { AppShell } from "@/components/layout/app-shell";
import { LetterForm } from "@/features/goals/letter-form";
import Image from "next/image";
import { NewYearGoalPhoto } from "@/features/goals/new-year-goal-photo";
import { newYearAwardImageUrl,type NewYearAward } from "@/features/goals/new-year-award-model";
import { type Letter } from "@/features/goals/model";

export default async function Page({searchParams}:{searchParams:Promise<{event?:string}>}){
  const {user,db,events,members}=await requireCoupleContext();
  const selected=(await searchParams).event;
  const event=events.find(e=>e.id===selected)??events[0];
  if(!event)return <AppShell><h1 className="text-3xl font-bold">새해 목표</h1><div className="mt-6 rounded-xl border border-border bg-panel p-5"><Flag className="text-gold"/><p className="mt-3">먼저 홈에서 시상식을 준비해 주세요.</p><Link href="/home" className="mt-3 inline-block text-gold">홈으로 이동 →</Link></div></AppShell>;
  const [progress,result,awardResult,photoResult]=await Promise.all([
    db.rpc("event_progress",{p_event_id:event.id}),
    db.from("events").select("new_year_letters(id,author_id,body,state,updated_at)").eq("id",event.id).single(),
    db.from("new_year_awards").select("id,author_id,image_path,state,updated_at").eq("event_id",event.id),
    db.from("new_year_goal_photos").select("id,author_id,updated_at").eq("event_id",event.id),
  ]);
  if(progress.error||!progress.data?.[0])throw Error("시상식 정보를 읽지 못했습니다.");
  if(result.error){
    if(["PGRST200","PGRST205","42P01"].includes(result.error.code))return <AppShell><h1 className="text-3xl font-bold">새해 목표</h1><p className="mt-5 rounded-xl border border-border p-4 text-muted">새해 목표 기능을 준비 중입니다. P3 DB 마이그레이션을 적용한 후 다시 방문해 주세요.</p></AppShell>;
    throw Error("새해 목표를 읽지 못했습니다.");
  }
  const stats=progress.data[0];
  const revealed=new Date(stats.server_now)>=new Date(stats.reveal_at);
  const year=event.season_year+1;
  const partner=members.find(m=>m.user_id!==user.id);
  const letters=result.data.new_year_letters as Letter[];
  const ownLetter=letters.find(l=>l.author_id===user.id);
  const received=revealed?letters.find(l=>l.author_id!==user.id&&l.state==="submitted"):undefined;
  const nickname=(id?:string)=>{const p=members.find(m=>m.user_id===id)?.profiles;return (Array.isArray(p)?p[0]:p)?.nickname??"상대방";};
  const partnerName=nickname(partner?.user_id);
  const awards=(awardResult.data??[]) as Pick<NewYearAward,"id"|"author_id"|"image_path"|"state"|"updated_at">[];
  const ownAward=awards.find(a=>a.author_id===user.id);
  const partnerAward=revealed?awards.find(a=>a.author_id!==user.id&&a.state==="submitted"):undefined;
  const photos=photoResult.data??[];
  const ownPhoto=photos.find(p=>p.author_id===user.id);
  const partnerPhoto=revealed?photos.find(p=>p.author_id!==user.id):undefined;
  const photoUrl=(p:{id:string;updated_at:string})=>"/api/new-year-goal-photo/"+p.id+"?v="+encodeURIComponent(p.updated_at);
  const ownImage=ownPhoto?photoUrl(ownPhoto):newYearAwardImageUrl(ownAward);
  const partnerImage=partnerPhoto?photoUrl(partnerPhoto):newYearAwardImageUrl(partnerAward);
  return <AppShell>
    <p className="text-xs tracking-[.2em] text-gold">{year} · OUR NEW YEAR</p><h1 className="mt-2 text-3xl font-bold">새해 목표</h1><p className="mt-2 text-sm text-muted">새해에 함께 이루고 싶은 것들을 이야기 나누고, 이미지로 저장하세요.</p>
    {events.length>1&&<nav aria-label="목표 연도" className="mt-4 flex flex-wrap gap-2">{events.map(e=><Link key={e.id} href={`/goals?event=${e.id}`} aria-current={e.id===event.id?"page":undefined} className={`rounded-lg border px-3 py-2 text-sm ${e.id===event.id?"border-gold text-gold":"border-border text-muted"}`}>{e.season_year+1}년</Link>)}</nav>}
    <section className="mt-6 space-y-3">
      {photoResult.error?<p className="rounded-xl border border-border p-4 text-sm text-muted">사진 등록 기능을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>:<NewYearGoalPhoto key={event.id} eventId={event.id} imageUrl={ownImage}/>}
      {partnerImage&&<Image src={partnerImage} alt={partnerName+"의 새해 목표 사진"} width={640} height={480} unoptimized className="max-h-80 w-full rounded-xl border border-border bg-midnight object-contain"/>}
    </section>
    <section className="mt-8 space-y-4"><h2 className="flex items-center gap-2 text-lg font-semibold"><Mail size={20} className="text-gold"/>새해에 전하는 편지</h2>
    {!revealed&&partner?<LetterForm key={event.id} eventId={event.id} letter={ownLetter} partnerName={partnerName}/>:<div className="rounded-xl border border-border bg-panel p-4"><h3 className="font-semibold text-champagne">내가 쓴 편지</h3><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted">{ownLetter?.body||"작성한 편지가 없어요."}</p>{ownLetter?.state==="draft"&&<p className="mt-2 text-xs text-gold">미제출 편지 · 상대에게 공개되지 않아요.</p>}{revealed&&<p className="mt-2 text-xs text-muted">편지 작성 마감</p>}</div>}
    <div className="rounded-xl border border-border bg-panel p-4"><h3 className="font-semibold text-champagne">받은 편지</h3>{revealed?<p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed">{received?.body??"아직 받은 편지가 없어요."}</p>:<p className="mt-3 flex items-center gap-2 text-sm text-muted"><LockKeyhole size={17} className="text-gold"/>공개 시각에 열어볼 수 있어요.</p>}</div>
    </section>
    <Link href={`/goals?event=${event.id}`} className="mt-5 inline-block text-sm text-muted">공개 상태 다시 확인</Link>
  </AppShell>;
}
