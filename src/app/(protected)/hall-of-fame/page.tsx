import Link from "next/link";
import { Award,LockKeyhole } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { requireMembership } from "@/features/couple/require-membership";
import { createClient } from "@/lib/supabase/server";
import { CertificateEditor } from "@/features/certificates/editor";
import { CertificateDownload,CertificatePreview } from "@/features/certificates/art";
import { certificateCategories,currentSource,imageUrl,validCertificate,type Candidate,type Certificate } from "@/features/certificates/model";

export default async function Page({searchParams}:{searchParams:Promise<{event?:string}>}){
  const {user,coupleId}=await requireMembership();
  const db=await createClient();
  const [events,members]=await Promise.all([
    db.from("events").select("id,season_year,reveal_at").eq("couple_id",coupleId).order("season_year",{ascending:false}),
    db.from("couple_members").select("user_id,profiles(nickname)").eq("couple_id",coupleId),
  ]);
  if(events.error||members.error)throw Error("시상식 정보를 조회하지 못했습니다.");
  const selected=(await searchParams).event;
  const event=events.data.find(e=>e.id===selected)??events.data[0];
  const nickname=(id:string)=>{
    const profile=members.data.find(m=>m.user_id===id)?.profiles;
    return (Array.isArray(profile)?profile[0]:profile)?.nickname??"멤버";
  };
  const partner=members.data.find(m=>m.user_id!==user.id);
  if(!event||!partner)return <AppShell><h1 className="text-3xl font-bold">명예의 전당</h1><div className="mt-6 rounded-2xl border border-border bg-panel p-5"><Award className="text-gold"/><p className="mt-3">커플 연결과 시상식 준비를 먼저 완료해 주세요.</p><Link href="/home" className="mt-4 inline-block text-gold">홈으로 이동 →</Link></div></AppShell>;
  const [progress,submissions,certs]=await Promise.all([
    db.rpc("event_progress",{p_event_id:event.id}),
    db.from("award_submissions").select("author_id,category_key,award_entries(id,rank,title,reason,updated_at,image_ready)").eq("event_id",event.id).eq("state","submitted"),
    db.from("award_certificates").select("id,author_id,category_key,entry_id,source_updated_at,award_title,source_title,message,giver_name,recipient_name,updated_at").eq("event_id",event.id),
  ]);
  if(progress.error||!progress.data?.[0]||submissions.error)throw Error("수상작 정보를 조회하지 못했습니다.");
  if(certs.error){
    if(certs.error.code==="PGRST205"||certs.error.code==="42P01")return <AppShell><h1 className="text-3xl font-bold">명예의 전당</h1><p className="mt-5 rounded-xl border border-border p-4 text-muted">상장 기능을 준비 중입니다. P2 DB 마이그레이션을 적용한 후 다시 방문해 주세요.</p></AppShell>;
    throw Error("상장을 조회하지 못했습니다.");
  }
  const stats=progress.data[0];
  const revealed=new Date(stats.server_now)>=new Date(stats.reveal_at);
  const date=new Intl.DateTimeFormat("ko-KR",{year:"numeric",month:"long",day:"numeric",timeZone:"Asia/Seoul"}).format(new Date(event.reveal_at));
  const own=(certs.data as Certificate[]).filter(c=>c.author_id===user.id);
  const mine=(key:string):Candidate[]=>[...(submissions.data.find(s=>s.author_id===user.id&&s.category_key===key)?.award_entries??[])].sort((a,b)=>a.rank-b.rank);
  const received=revealed?(certs.data as Certificate[]).filter(c=>c.author_id!==user.id):[];
  const complete=own.filter(c=>validCertificate(c,mine(c.category_key))).length;
  return <AppShell>
    <p className="text-xs tracking-[.2em] text-gold">{event.season_year} OUR AWARDS</p>
    <h1 className="mt-2 text-3xl font-bold">명예의 전당</h1>
    <p className="mt-2 text-sm text-muted">우리의 추억을 상대에게 전하는 상장으로 남겨요.</p>
    {events.data.length>1&&<nav aria-label="시상식 연도" className="mt-4 flex flex-wrap gap-2">{events.data.map(e=><Link key={e.id} aria-current={e.id===event.id?"page":undefined} href={`/hall-of-fame?event=${e.id}`} className={`rounded-lg border px-3 py-2 text-sm ${e.id===event.id?"border-gold text-gold":"border-border text-muted"}`}>{e.season_year}</Link>)}</nav>}
    <section className="mt-6 rounded-2xl border border-gold/70 bg-panel-raised p-5">
      <p className="flex items-center gap-2 text-sm text-gold"><LockKeyhole size={16}/>{revealed?"상장 공개 완료":"상대방 상장은 공개 시각까지 비공개"}</p>
      <div className="mt-4 flex items-end justify-between"><h2 className="text-lg font-semibold">내가 준비한 상장</h2><p className="font-display text-2xl text-champagne">{complete} / 5</p></div>
      <progress value={complete} max={5} className="mt-2 h-2 w-full accent-gold"/>
      <p className="mt-2 text-xs text-muted">수여일 · {date}</p>
    </section>
    <h2 className="mt-7 mb-3 text-lg font-semibold">부문별 수상작</h2>
    <div className="space-y-3">{certificateCategories.slice(0,4).map(category=><CertificateEditor key={event.id+category.key} eventId={event.id} year={event.season_year} date={date} category={category} candidates={mine(category.key)} saved={own.find(c=>c.category_key===category.key)} giver={nickname(user.id)} recipient={nickname(partner.user_id)}/>)}</div>
    <h2 className="mt-7 mb-3 text-lg font-semibold">특별 공로상</h2>
    <CertificateEditor key={event.id+"special"} eventId={event.id} year={event.season_year} date={date} category={certificateCategories[4]} candidates={[]} saved={own.find(c=>c.category_key==="special")} giver={nickname(user.id)} recipient={nickname(partner.user_id)}/>
    <h2 className="mt-8 mb-3 text-lg font-semibold">내가 받은 상장</h2>
    {!revealed?<div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted"><LockKeyhole className="mx-auto mb-3 text-gold"/>{date} 시상식 공개 시각까지 비밀이에요.</div>:received.length?<div className="space-y-6">{certificateCategories.map(category=>{
      const cert=received.find(c=>c.category_key===category.key);if(!cert)return null;
      const candidates=submissions.data.find(s=>s.author_id===cert.author_id&&s.category_key===category.key)?.award_entries??[];
      if(!validCertificate(cert,candidates))return null;
      const art={year:event.season_year,date,title:cert.award_title,english:category.english,giver:cert.giver_name,recipient:cert.recipient_name,moment:cert.source_title??undefined,message:cert.message,imageUrl:imageUrl(currentSource(cert,candidates))};
      return <div key={cert.id} className="space-y-3"><CertificatePreview art={art}/><CertificateDownload art={art}/></div>;
    })}</div>:<p className="rounded-xl border border-border p-4 text-sm text-muted">아직 받은 상장이 없어요.</p>}
    <Link href={`/hall-of-fame?event=${event.id}`} className="mt-5 inline-block text-sm text-muted">공개 상태 다시 확인</Link>
  </AppShell>;
}
