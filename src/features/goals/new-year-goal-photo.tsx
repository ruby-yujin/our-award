"use client";
import Image from "next/image";
import { Camera } from "lucide-react";
import { useRef,useState } from "react";
import { compressAwardPhoto } from "@/features/awards/photo-input";
import { saveNewYearGoalPhoto } from "./new-year-award-action";
import type { NewYearAwardState } from "./new-year-award-model";

export function NewYearGoalPhoto({eventId,imageUrl}:{eventId:string;imageUrl?:string}){
  const [busy,setBusy]=useState(false);
  const [localPreview,setLocalPreview]=useState<string>();
  const [state,setState]=useState<NewYearAwardState>({});
  const running=useRef(false);
  const visiblePhoto=localPreview??imageUrl;
  async function save(file?:File){
    if(!file||running.current)return;
    running.current=true;setBusy(true);setState({});
    try{
      const prepared=await compressAwardPhoto(file);
      const form=new FormData();form.set("eventId",eventId);form.set("photo",prepared.file);
      const result=await saveNewYearGoalPhoto(form);
      if(result.saved)setLocalPreview(prepared.preview);
      setState(result);
    }catch(e){setState({error:e instanceof Error?e.message:"사진을 저장하지 못했어요."});}
    finally{running.current=false;setBusy(false);}
  }
  return <div className="space-y-3">
    {visiblePhoto&&<Image src={visiblePhoto} alt="새해 목표 사진" width={640} height={480} unoptimized className="max-h-80 w-full rounded-xl border border-border bg-midnight object-contain"/>}
    <label className="flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-xl border border-gold/70 bg-panel-raised px-4 py-4 text-sm font-semibold text-champagne focus-within:outline focus-within:outline-gold">
      <Camera size={20}/><span>{busy?"사진 저장 중…":visiblePhoto?"사진 변경":"사진 등록"}</span>
      <input type="file" accept="image/jpeg,image/png,image/webp" aria-label={visiblePhoto?"사진 변경":"사진 등록"} disabled={busy} className="sr-only" onChange={e=>{const file=e.target.files?.[0];e.target.value="";void save(file);}}/>
    </label>
    {state.error&&<p role="alert" className="text-sm text-danger">{state.error}</p>}
    {state.message&&<p role="status" className="text-sm text-success">{state.message}</p>}
  </div>;
}
