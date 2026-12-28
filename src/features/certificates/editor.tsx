"use client";
import { useActionState,useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Award,ChevronDown,Check,Gift,LockKeyhole } from "lucide-react";
import { saveCertificate } from "./actions";
import { CertificateDownload,CertificatePreview } from "./art";
import { currentSource,imageUrl,validCertificate,type Candidate,type Category,type Certificate,type CertificateArt,type SaveState } from "./model";

type Props={eventId:string;year:number;date:string;category:Category;candidates:Candidate[];saved?:Certificate;giver:string;recipient:string};
export function CertificateEditor({eventId,year,date,category,candidates,saved,giver,recipient}:Props){
  const special=category.key==="special";
  const valid=!!saved&&validCertificate(saved,candidates);
  const [open,setOpen]=useState(false);
  const [selected,setSelected]=useState(saved?.entry_id??"");
  const [title,setTitle]=useState(saved?.award_title??(special?"":category.title));
  const [message,setMessage]=useState(saved?.message??"");
  const [state,action,pending]=useActionState(saveCertificate,{} as SaveState);
  const candidate=candidates.find(c=>c.id===selected);
  const art:CertificateArt={year,date,title:special?title||"특별 공로상":category.title,english:category.english,recipient,giver,moment:candidate?.title,message,imageUrl:imageUrl(candidate)};
  const savedArt:CertificateArt|undefined=saved&&valid?{year,date,title:saved.award_title,english:category.english,recipient:saved.recipient_name,giver:saved.giver_name,moment:saved.source_title??undefined,message:saved.message,imageUrl:imageUrl(currentSource(saved,candidates))}:undefined;
  return <section className="rounded-2xl border border-border bg-panel">
    <button type="button" onClick={()=>setOpen(v=>!v)} aria-expanded={open} className="flex w-full items-center gap-3 p-4 text-left">
      <div className="grid size-12 shrink-0 place-items-center rounded-full border border-gold/40 bg-panel-raised text-gold">{special?<Gift size={23}/>:<Award size={24}/>}</div>
      <div className="min-w-0 flex-1"><p className="text-[10px] tracking-widest text-gold">{category.english}</p><h3 className="mt-1 font-semibold">{special&&saved?saved.award_title:category.title}</h3><p className="mt-1 flex items-center gap-1 text-xs text-muted">{valid?<><Check size={13} className="text-success"/> 제작 완료</>:saved?"수상작 재확인 필요":special?"나만의 상을 만들어 보세요":candidates.length?"수상작 선정하기":"P1 제출 필요"}</p></div>
      <ChevronDown className={`shrink-0 text-gold transition-transform ${open?"rotate-180":""}`} size={18}/>
    </button>
    {open&&<div className="space-y-4 border-t border-border p-4">
      {saved&&!valid&&<p role="status" className="rounded-lg border border-gold/50 p-3 text-sm text-champagne">P1 답변이 변경되었어요. 수상작을 다시 선택하고 저장해야 상장이 공개됩니다.</p>}
      {!special&&!candidates.length?<div className="rounded-xl bg-midnight p-4 text-sm text-muted">해당 부문의 TOP3를 최종 제출한 후 수상작을 선택할 수 있어요.<Link className="mt-3 block text-gold" href={`/awards?event=${eventId}`}>시상식으로 이동 →</Link></div>:
      <form action={action} className="space-y-4">
        <input type="hidden" name="eventId" value={eventId}/><input type="hidden" name="category" value={category.key}/>
        <input type="hidden" name="sourceUpdatedAt" value={candidate?.updated_at??""}/>
        <fieldset disabled={pending} className="space-y-4">
          {special?<label className="block text-sm text-muted">특별상 이름<input name="title" required maxLength={80} value={title} onChange={e=>setTitle(e.target.value)} placeholder="예: 평생 내 편이 되어줘서 고마워상" className="mt-2 min-h-12 w-full rounded-lg border border-border bg-midnight px-3 text-base text-ivory"/></label>:<fieldset className="space-y-2"><legend className="mb-2 text-sm text-muted">최종 수상작 · 하나만 선택</legend>
          {candidates.map(c=><label key={c.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 ${selected===c.id?"border-gold bg-panel-raised":"border-border bg-midnight"}`}>
            <input type="radio" name="entryId" required value={c.id} checked={selected===c.id} onChange={()=>{setSelected(c.id);setMessage(c.reason.slice(0,300));}} className="shrink-0 accent-gold"/>
            {c.image_ready&&<Image src={imageUrl(c,"thumb")!} alt="" width={64} height={64} loading="lazy" decoding="async" unoptimized className="size-14 shrink-0 rounded-md object-cover"/>}
            <div className="min-w-0"><p className="text-xs text-gold">TOP {c.rank}</p><p className="mt-1 font-medium break-words">{c.title}</p><p className="mt-1 text-xs break-words text-muted">{c.reason}</p></div>
          </label>)}</fieldset>}
          <label className="block text-sm text-muted">상장 문구 <span className="float-right">{message.length}/300</span><textarea name="message" required maxLength={300} rows={4} value={message} onChange={e=>setMessage(e.target.value)} placeholder="상대에게 전하고 싶은 마음을 적어 주세요." className="mt-2 w-full rounded-lg border border-border bg-midnight p-3 text-base text-ivory"/></label>
        </fieldset>
        <CertificatePreview art={art}/>
        {state.error&&<p role="alert" className="text-sm text-danger">{state.error}</p>}
        {state.message&&<p role="status" className="text-sm text-success">{state.message}</p>}
        <button type="submit" disabled={pending||!message.trim()||(special?!title.trim():!candidate)} className="min-h-12 w-full rounded-xl bg-champagne px-3 text-sm font-semibold text-midnight disabled:opacity-50">{pending?"저장 중…":"상장 저장하기"}</button>
      </form>}
      {savedArt&&<div className="space-y-2"><p className="text-xs text-muted">다운로드에는 마지막으로 저장한 상장이 사용됩니다.</p><CertificateDownload art={savedArt}/></div>}
      <p className="flex items-center gap-2 text-xs text-muted"><LockKeyhole size={14}/> 시상식 공개 시각 전까지 상대에게 비공개</p>
    </div>}
  </section>;
}
