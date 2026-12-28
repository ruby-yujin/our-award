"use client";
import { useActionState,useState } from "react";
import { LockKeyhole,Mail } from "lucide-react";
import { saveLetter } from "./actions";
import type { GoalState,Letter } from "./model";
export function LetterForm({eventId,letter,partnerName}:{eventId:string;letter?:Letter;partnerName:string}){
  const [body,setBody]=useState(letter?.body??"");
  const [state,action,pending]=useActionState(saveLetter,{} as GoalState);
  return <form action={action} className="space-y-4 rounded-2xl border border-gold/50 bg-panel-raised p-5">
    <input type="hidden" name="eventId" value={eventId}/>
    <div className="flex gap-3"><div className="grid size-12 shrink-0 place-items-center rounded-full border border-gold/60 text-gold"><Mail size={22}/></div><div className="min-w-0"><h3 className="break-words font-semibold text-champagne">To. {partnerName}</h3><p className="mt-1 text-xs text-muted">{letter?.state==="submitted"?"최종 제출 완료":letter?"임시 저장됨":"소중한 마음을 편지로 남겨보세요."}</p></div></div>
    <label className="block text-sm text-muted">편지 내용 <span className="float-right">{body.length}/600</span><textarea name="body" maxLength={600} rows={7} value={body} onChange={e=>setBody(e.target.value)} placeholder="함께한 올해, 그리고 우리가 맞이할 새해에 전하고 싶은 이야기…" className="mt-2 w-full resize-y rounded-xl border border-border bg-midnight p-3 text-base leading-relaxed text-ivory"/></label>
    <p className="flex items-start gap-2 text-xs leading-relaxed text-muted"><LockKeyhole className="mt-0.5 shrink-0" size={15}/>시상식 공개 시각 전까지 상대에게 비공개예요. 최종 제출한 편지만 공개되며, 공개 시각 이후에는 수정할 수 없어요.</p>
    {state.error&&<p role="alert" className="text-sm text-danger">{state.error}</p>}{state.message&&<p role="status" className="text-sm text-success">{state.message}</p>}
    <div className="grid grid-cols-2 gap-2"><button type="submit" name="intent" value="draft" disabled={pending} className="min-h-12 rounded-xl border border-gold text-sm text-champagne disabled:opacity-50">임시 저장</button><button type="submit" name="intent" value="submit" disabled={pending||!body.trim()} className="min-h-12 rounded-xl bg-champagne text-sm font-semibold text-midnight disabled:opacity-50">{pending?"저장 중…":"최종 제출"}</button></div>
  </form>;
}
