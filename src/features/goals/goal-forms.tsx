"use client";
import { useActionState,useState } from "react";
import { Check,Plus,Pencil,Trash2 } from "lucide-react";
import { saveGoal } from "./actions";
import { canEditGoal,type Goal,type GoalState } from "./model";
const inputClass="mt-2 min-h-12 w-full min-w-0 rounded-lg border border-border bg-midnight px-3 text-base text-ivory";
function Feedback({state}:{state:GoalState}){
  return state.error?<p role="alert" className="text-sm text-danger">{state.error}</p>:state.message?<p role="status" className="text-xs text-success">{state.message}</p>:null;
}
function DateField({year,date,onChange}:{year:number;date:string;onChange:(v:string)=>void}){
  return <label className="block text-xs text-muted">목표 날짜 (선택)<input className={inputClass} type="date" name="targetDate" min={year+"-01-01"} max={year+"-12-31"} value={date} onChange={e=>onChange(e.target.value)}/></label>;
}
export function GoalCreate({eventId,kind,year,limit}:{eventId:string;kind:Goal["kind"];year:number;limit:boolean}){
  const [open,setOpen]=useState(false);
  const [title,setTitle]=useState("");
  const [date,setDate]=useState("");
  const [state,action,pending]=useActionState(async (prev:GoalState,form:FormData)=>{
    const result=await saveGoal(prev,form);
    if(!result.error){setTitle("");setDate("");setOpen(false);}
    return result;
  },{});
  return <div className="mt-3 space-y-3">
    <button type="button" aria-expanded={open} disabled={limit||pending} onClick={()=>setOpen(v=>!v)} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-gold/75 text-sm text-champagne disabled:opacity-50"><Plus size={18}/>{limit?"최대 30개 등록 완료":"목표 추가"}</button>
    <Feedback state={state}/>
    {open&&!limit&&<form action={action} className="space-y-3 rounded-xl border border-gold/40 bg-midnight p-4">
      <input type="hidden" name="operation" value="create"/><input type="hidden" name="eventId" value={eventId}/><input type="hidden" name="kind" value={kind}/>
      <label className="block text-xs text-muted">목표 이름<input name="title" className={inputClass} required maxLength={100} value={title} onChange={e=>setTitle(e.target.value)} placeholder={kind==="shared"?"예: 함께 새로운 곳으로 여행 가기":"예: 일주일에 두 번 운동하기"}/></label>
      <DateField year={year} date={date} onChange={setDate}/>
      <div className="grid grid-cols-2 gap-2"><button type="button" onClick={()=>setOpen(false)} className="min-h-12 rounded-xl border border-border text-sm text-muted" disabled={pending}>취소</button><button type="submit" disabled={pending||!title.trim()} className="min-h-12 rounded-xl bg-champagne text-sm font-bold text-midnight disabled:opacity-50">{pending?"저장 중…":"저장"}</button></div>
    </form>}
  </div>;
}
export function GoalCard({goal,eventId,userId,year,authorName}:{goal:Goal;eventId:string;userId:string;year:number;authorName:string}){
  const editable=canEditGoal(goal,userId);
  const own=goal.author_id===userId;
  const completed=!!goal.completed_at;
  const [editing,setEditing]=useState(false);
  const [confirmDelete,setConfirmDelete]=useState(false);
  const [title,setTitle]=useState(goal.title);
  const [date,setDate]=useState(goal.target_date??"");
  const [state,action,pending]=useActionState(async(prev:GoalState,form:FormData)=>{
    const result=await saveGoal(prev,form);
    if(!result.error){setEditing(false);setConfirmDelete(false);}
    return result;
  },{});
  return <article className="rounded-xl border border-border bg-panel p-3 sm:p-4">
    <div className="flex items-start gap-3">
      {editable?<form action={action}>
        <input type="hidden" name="eventId" value={eventId}/><input type="hidden" name="goalId" value={goal.id}/><input type="hidden" name="operation" value="complete"/><input type="hidden" name="completed" value={String(!completed)}/>
        <button type="submit" role="checkbox" aria-checked={completed} aria-label={goal.title+" 완료 상태"} disabled={pending} className="grid size-11 shrink-0 place-items-center rounded-full border border-gold/70 text-gold disabled:opacity-50">{completed?<Check size={22}/>:<span className="size-4 rounded-full border border-gold/40"/>}</button>
      </form>:<div className="grid size-11 shrink-0 place-items-center rounded-full border border-border text-muted" role="img" aria-label={completed?"완료":"진행 중"}>{completed?<Check size={20}/>:<span className="size-3 rounded-full border border-muted"/>}</div>}
      <div className="min-w-0 flex-1 pt-1"><h3 className={`break-words text-sm font-medium leading-relaxed ${completed?"text-muted line-through":"text-ivory"}`}>{goal.title}</h3><p className="mt-1 text-xs text-muted">{authorName}{goal.target_date?" · "+goal.target_date:""}</p></div>
      {editable&&<button type="button" disabled={pending} aria-label="목표 수정" onClick={()=>{setTitle(goal.title);setDate(goal.target_date??"");setEditing(v=>!v);setConfirmDelete(false);}} className="grid size-10 shrink-0 place-items-center rounded-lg text-gold"><Pencil size={16}/></button>}
    </div>
    {editing&&editable&&<form action={action} className="mt-3 space-y-3 border-t border-border pt-3">
      <input type="hidden" name="eventId" value={eventId}/><input type="hidden" name="goalId" value={goal.id}/><input type="hidden" name="operation" value="edit"/>
      <label className="block text-xs text-muted">목표 이름<input name="title" className={inputClass} required maxLength={100} value={title} onChange={e=>setTitle(e.target.value)}/></label>
      <DateField year={year} date={date} onChange={setDate}/>
      <div className="flex gap-2"><button type="button" disabled={pending} onClick={()=>setEditing(false)} className="min-h-12 flex-1 rounded-lg border border-border text-sm text-muted">취소</button><button type="submit" disabled={pending||!title.trim()} className="min-h-12 flex-1 rounded-lg bg-champagne text-sm font-semibold text-midnight disabled:opacity-50">{pending?"저장 중…":"수정 저장"}</button></div>
      {own&&<button type="button" disabled={pending} onClick={()=>{setEditing(false);setConfirmDelete(true);}} className="flex min-h-11 items-center gap-2 text-sm text-danger"><Trash2 size={16}/>목표 삭제</button>}
    </form>}
    {confirmDelete&&own&&<form action={action} className="mt-3 space-y-2 rounded-lg border border-danger/40 p-3">
      <input type="hidden" name="eventId" value={eventId}/><input type="hidden" name="goalId" value={goal.id}/><input type="hidden" name="operation" value="delete"/>
      <p className="text-sm">이 목표를 삭제할까요?</p>
      <div className="grid grid-cols-2 gap-2"><button type="button" onClick={()=>setConfirmDelete(false)} disabled={pending} className="min-h-11 rounded-lg border border-border text-sm">취소</button><button type="submit" disabled={pending} className="min-h-11 rounded-lg border border-danger text-sm text-danger">{pending?"삭제 중…":"삭제"}</button></div>
    </form>}
    <div className={state.error||state.message?"mt-2":""}><Feedback state={state}/></div>
  </article>;
}
