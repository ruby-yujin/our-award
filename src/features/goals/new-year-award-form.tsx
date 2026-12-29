"use client";
import Image from "next/image";
import { useActionState,useState } from "react";
import { LockKeyhole,Trophy } from "lucide-react";
import { PhotoInput,type PhotoChange } from "@/features/awards/photo-input";
import { saveNewYearAward } from "./new-year-award-action";
import { newYearAwardImageUrl,type NewYearAward,type NewYearAwardState } from "./new-year-award-model";

const field="mt-2 w-full resize-y rounded-xl border border-border bg-midnight p-3 text-base leading-relaxed text-ivory";
export function NewYearAwardForm({eventId,award}:{eventId:string;award?:NewYearAward}){
  const [title,setTitle]=useState(award?.title??"");
  const [recipient,setRecipient]=useState(award?.recipient??"");
  const [speech,setSpeech]=useState(award?.speech??"");
  const [photo,setPhoto]=useState<PhotoChange>({kind:"keep"});
  const [processing,setProcessing]=useState(false);
  const [state,action,pending]=useActionState(async(previous:NewYearAwardState,form:FormData)=>{
    if(photo.kind==="replace")form.set("photo",photo.file);
    if(photo.kind==="remove")form.set("removePhoto","true");
    const result=await saveNewYearAward(previous,form);
    if(result.saved)setPhoto({kind:"keep"});
    return result;
  },{} as NewYearAwardState);
  const status=state.saved??award?.state;
  return <form action={action} className="space-y-4 rounded-2xl border border-gold/50 bg-panel-raised p-5">
    <input type="hidden" name="eventId" value={eventId}/>
    <div className="flex items-center gap-3"><div className="grid size-12 shrink-0 place-items-center rounded-full border border-gold/60 text-gold"><Trophy size={23}/></div><div><h3 className="font-semibold text-champagne">나만의 새해 상장</h3><p className="mt-1 text-xs text-muted">{status==="submitted"?"최종 제출 완료":status==="draft"?"임시 저장됨":"새해를 맞아 특별한 상장을 만들어 보세요."}</p></div></div>
    <fieldset disabled={pending} className="space-y-4">
      <label className="block text-sm text-muted">상장 이름 <span className="float-right">{title.length}/80</span><textarea name="title" rows={2} value={title} onChange={e=>setTitle(e.target.value)} maxLength={80} placeholder="예: 올해의 든든한 동반자상" className={field}/></label>
      <label className="block text-sm text-muted">수상자 <span className="float-right">{recipient.length}/40</span><textarea name="recipient" rows={2} value={recipient} onChange={e=>setRecipient(e.target.value)} maxLength={40} placeholder="수상자 이름을 입력해 주세요." className={field}/></label>
      <label className="block text-sm text-muted">수상소감 <span className="float-right">{speech.length}/300</span><textarea name="speech" rows={4} value={speech} onChange={e=>setSpeech(e.target.value)} maxLength={300} placeholder="수상소감을 남겨 주세요." className={field}/></label>
      <PhotoInput rank={1} label="새해 상장" existing={newYearAwardImageUrl(award)} value={photo} onChange={setPhoto} onBusy={setProcessing} disabled={pending}/>
    </fieldset>
    <p className="flex items-start gap-2 text-xs leading-relaxed text-muted"><LockKeyhole size={15} className="mt-0.5 shrink-0"/>최종 제출한 상장과 사진만 시상식 공개 시각에 상대방에게 공개돼요. 공개 후에는 수정할 수 없어요.</p>
    {state.error&&<p role="alert" className="text-sm text-danger">{state.error}</p>}{state.message&&<p role="status" className="text-sm text-success">{state.message}</p>}
    <div className="grid grid-cols-2 gap-2"><button type="submit" name="intent" value="draft" disabled={pending||processing} className="min-h-12 rounded-xl border border-gold text-sm text-champagne disabled:opacity-50">임시 저장</button><button type="submit" name="intent" value="submit" disabled={pending||processing||!title.trim()||!recipient.trim()||!speech.trim()} className="min-h-12 rounded-xl bg-champagne text-sm font-semibold text-midnight disabled:opacity-50">{pending?"저장 중…":"최종 제출"}</button></div>
  </form>;
}
export function NewYearAwardCard({award,label}:{award:NewYearAward;label:string}){
  const image=newYearAwardImageUrl(award);
  return <article className="space-y-3 rounded-2xl border border-gold/60 bg-panel-raised p-5"><p className="text-xs text-gold">{label}</p>{image&&<Image src={image} alt="새해 상장 사진" width={640} height={360} unoptimized className="max-h-64 w-full rounded-lg bg-midnight object-contain"/>}<h3 className="whitespace-pre-wrap break-words text-xl font-semibold text-champagne">{award.title||"제목 없음"}</h3><p className="whitespace-pre-wrap break-words text-sm text-gold">수상자 · {award.recipient||"미입력"}</p><p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{award.speech||"수상소감 없음"}</p>{award.state==="draft"&&<p className="text-xs text-muted">미제출 · 상대에게 공개되지 않아요.</p>}</article>;
}
