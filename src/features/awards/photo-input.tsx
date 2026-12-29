"use client";
import Image from "next/image";
import { Camera, X } from "lucide-react";
import { useState } from "react";
export type PhotoChange={kind:"keep"|"remove"}|{kind:"replace";file:File;preview:string};
const maxOriginal=10*1024*1024;
const maxCompressed=900*1024;

export async function compressAwardPhoto(file:File):Promise<{file:File;preview:string}>{
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>maxOriginal||!file.size)throw Error("JPG, PNG 또는 WebP 사진을 10MB 이하로 선택해 주세요.");
  const bitmap=await createImageBitmap(file);
  try{
    const ratio=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement("canvas");
    canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
    const ctx=canvas.getContext("2d");if(!ctx)throw Error("사진을 처리할 수 없어요.");
    ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    for(const quality of [.85,.7,.55,.4]){
      const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/jpeg",quality));
      if(blob&&blob.size<=maxCompressed){
        const compressed=new File([blob],"photo.jpg",{type:"image/jpeg"});
        const preview=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;reader.readAsDataURL(blob);});
        return {file:compressed,preview};
      }
    }
    throw Error("사진 용량이 너무 커요. 다른 사진을 선택해 주세요.");
  }finally{bitmap.close();}
}
export function PhotoInput({rank,label,existing,value,onChange,onBusy,disabled}:{rank:number;label?:string;existing?:string;value:PhotoChange;onChange:(change:PhotoChange)=>void;onBusy:(busy:boolean)=>void;disabled:boolean}){
  const photoLabel=label??`TOP ${rank}`;
  const [busy,setBusy]=useState(false),[error,setError]=useState("");
  const preview=value.kind==="replace"?value.preview:value.kind==="keep"?existing:undefined;
  async function select(file?:File){
    if(!file)return;
    setBusy(true);onBusy(true);setError("");
    try{const result=await compressAwardPhoto(file);onChange({kind:"replace",...result});}
    catch(e){setError(e instanceof Error?e.message:"사진을 읽지 못했어요.");}
    finally{setBusy(false);onBusy(false);}
  }
  return <div className="space-y-2"><p className="text-xs text-muted">사진 <span className="float-right">{preview?"1":"0"}/1</span></p>
    {preview?<div className="relative overflow-hidden rounded-xl border border-border bg-midnight"><Image src={preview} unoptimized alt={`${photoLabel} 첨부 사진`} width={640} height={360} loading="lazy" decoding="async" className="h-40 w-full object-contain"/><button type="button" disabled={disabled||busy} onClick={()=>{onChange({kind:"remove"});setError("");}} aria-label={`${photoLabel} 사진 삭제`} className="absolute right-2 top-2 grid size-9 place-items-center rounded-full bg-midnight/90 text-ivory"><X size={17}/></button></div>:null}
    <label className="flex min-h-20 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-midnight/60 px-3 py-3 text-center text-xs text-muted focus-within:outline focus-within:outline-gold"><Camera size={23} className="text-gold"/><span>{busy?"사진 처리 중…":preview?"사진 변경":"사진 1장 추가 (선택)"}</span><span className="text-[11px]">JPG · PNG · WebP · 최대 10MB</span><input aria-label={`${photoLabel} 사진 1장`} type="file" accept="image/jpeg,image/png,image/webp" disabled={disabled||busy} className="sr-only" onChange={e=>{const file=e.target.files?.[0];e.target.value="";void select(file);}}/></label>
    {error&&<p role="alert" className="text-xs text-danger">{error}</p>}
  </div>;
}
