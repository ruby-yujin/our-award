"use client";
import { useActionState, useState } from "react";
import { ChevronDown, Check, LockKeyhole } from "lucide-react";
import { saveAward } from "./actions";
import { PhotoInput, type PhotoChange } from "./photo-input";
import type { AwardEntry, AwardFormState } from "./validation";

const initial:AwardFormState={};
export function AwardForm({eventId,category,title,description,entries,submitted}:{eventId:string;category:string;title:string;description:string;entries:(AwardEntry & {imageUrl?:string})[];submitted:boolean}) {
  const [photos,setPhotos]=useState<PhotoChange[]>([{kind:"keep"},{kind:"keep"},{kind:"keep"}]);
  const [processing,setProcessing]=useState(0);
  const [state,action,pending]=useActionState(async (previous:AwardFormState,form:FormData)=>{
    photos.forEach((photo,index)=>{
      if(photo.kind==="replace")form.set(`photo${index+1}`,photo.file);
      else if(photo.kind==="remove")form.set(`removePhoto${index+1}`,"true");
    });
    const result=await saveAward(previous,form);
    if(result.saved)setPhotos([{kind:"keep"},{kind:"keep"},{kind:"keep"}]);
    return result;
  },initial);
  const [values,setValues]=useState(entries);
  const [open,setOpen]=useState(false);
  const isSubmitted=state.saved?state.saved==="submitted":submitted;
  const count=values.filter(e=>e.title.trim()&&e.reason.trim()).length;
  function update(index:number,field:keyof AwardEntry,value:string){setValues(prev=>prev.map((e,i)=>i===index?{...e,[field]:value}:e));}
  return <section className="rounded-2xl border border-border bg-panel">
    <button type="button" aria-expanded={open} onClick={()=>setOpen(!open)} className="flex w-full items-start gap-4 p-5 text-left">
      <div className="min-w-0 flex-1"><h2 className="font-semibold">{title}</h2><p className="mt-1 text-sm text-muted">{description}</p><span className="mt-3 inline-flex items-center gap-1 rounded-md bg-panel-raised px-2 py-1 text-xs text-gold">{isSubmitted?<><Check size={13}/> 제출 완료</>: `${count}/3 작성`}</span></div><ChevronDown size={20} className={`mt-1 text-gold transition-transform ${open?"rotate-180":""}`}/>
    </button>
    {open&&<form action={action} className="space-y-5 border-t border-border p-5">
      <input type="hidden" name="eventId" value={eventId}/><input type="hidden" name="category" value={category}/>
      {values.map((entry,index)=><fieldset key={index} disabled={pending} className="space-y-3 rounded-xl border border-border p-3">
        <legend className="px-2 font-display text-lg text-champagne">TOP {index+1}</legend>
        <PhotoInput rank={index+1} existing={entries[index]?.imageUrl} value={photos[index]} disabled={pending} onBusy={busy=>setProcessing(n=>Math.max(0,n+(busy?1:-1)))} onChange={photo=>setPhotos(prev=>prev.map((v,i)=>i===index?photo:v))}/>
        <label className="block text-xs text-muted">제목 <span className="float-right">{entry.title.length}/80</span><input name={`title${index+1}`} value={entry.title} onChange={e=>update(index,"title",e.target.value)} maxLength={80} placeholder="어떤 순간이었나요?" className="mt-2 min-h-12 w-full rounded-lg border border-border bg-midnight px-3 text-base text-ivory"/></label>
        <label className="block text-xs text-muted">이유 <span className="float-right">{entry.reason.length}/100</span><textarea name={`reason${index+1}`} value={entry.reason} onChange={e=>update(index,"reason",e.target.value)} maxLength={100} rows={3} placeholder="기억에 남은 이유를 3문장 정도로 짧게 적어 주세요." className="mt-2 w-full resize-y rounded-lg border border-border bg-midnight p-3 text-base text-ivory"/></label>
      </fieldset>)}
      {isSubmitted&&<p className="text-xs text-muted">수정 후 임시저장하면 제출 상태가 해제됩니다.</p>}
      {state.error&&<p role="alert" className="text-sm text-danger">{state.error}</p>}
      {state.message&&<p role="status" className="text-sm text-success">{state.message}</p>}
      <div className="grid grid-cols-2 gap-3"><button type="submit" name="intent" value="draft" disabled={pending||processing>0} className="min-h-12 rounded-xl border border-gold px-3 text-sm text-gold disabled:opacity-50">임시 저장</button><button type="submit" name="intent" value="submit" disabled={pending||processing>0||count!==3} className="min-h-12 rounded-xl bg-champagne px-3 text-sm font-semibold text-midnight disabled:opacity-50">{pending?"저장 중…":"최종 제출"}</button></div>
      <p className="flex items-center gap-2 text-xs text-muted"><LockKeyhole size={14}/> 공개 전까지 상대방에게 보이지 않아요.</p>
    </form>}
  </section>;
}
