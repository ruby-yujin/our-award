"use client";
import { useState } from "react";
import Image from "next/image";
import { Award, Download, Trophy } from "lucide-react";
import type { CertificateArt } from "./model";
import { previewImageUrl } from "@/lib/media/image-variant";

export function CertificatePreview({art}:{art:CertificateArt}){
  return <article className="relative overflow-hidden border border-gold bg-[#11100e] p-2 text-center shadow-lg">
    <div className="flex flex-col items-center gap-3 border border-[#6e5832] px-4 py-6 sm:px-6">
      <p className="font-display text-xs tracking-[.22em] text-gold">{art.year} OUR AWARDS</p>
      <Trophy className="text-champagne" size={40} strokeWidth={1.2}/>
      <p className="text-[10px] tracking-[.18em] text-gold">{art.english}</p>
      <h3 className="w-full text-xl font-bold break-words text-champagne">{art.title}</h3>
      <p className="w-full text-lg font-semibold break-words text-ivory">{art.recipient}</p>
      {art.moment&&<p className="w-full text-sm break-words text-gold">수상작 · {art.moment}</p>}
      {art.imageUrl&&<Image src={previewImageUrl(art.imageUrl,"preview")} alt="최종 수상작 사진" width={640} height={360} loading="lazy" decoding="async" unoptimized className="max-h-44 w-full rounded-sm object-contain"/>}
      <div className="h-px w-3/4 bg-border"/>
      <p className="w-full text-sm leading-relaxed break-words whitespace-pre-wrap text-ivory">{art.message||"상장에 담을 마음을 적어 주세요."}</p>
      <p className="mt-2 text-xs text-muted">{art.date}</p>
      <div className="flex max-w-full items-center gap-2 text-sm text-gold"><span className="min-w-0 break-words">수여자 {art.giver}</span><Award className="shrink-0" size={27}/></div>
    </div>
  </article>;
}

// Canvas export is entirely local; protected photos use the same authenticated
// endpoint as the P1 UI. No extra upload, public URL or third-party conversion.
async function renderPng(art:CertificateArt):Promise<Blob>{
  await document.fonts.ready;
  const canvas=document.createElement("canvas");
  canvas.width=1200;canvas.height=1600;
  const ctx=canvas.getContext("2d");
  if(!ctx)throw Error("Canvas unavailable");
  const gold="#d5b574",ivory="#f5e6c9";
  const gradient=ctx.createLinearGradient(0,0,1200,1600);
  gradient.addColorStop(0,"#262019");gradient.addColorStop(.45,"#11100e");gradient.addColorStop(1,"#18140f");
  ctx.fillStyle=gradient;ctx.fillRect(0,0,1200,1600);
  ctx.strokeStyle=gold;ctx.lineWidth=3;ctx.strokeRect(38,38,1124,1524);
  ctx.strokeStyle="#77603a";ctx.lineWidth=2;ctx.strokeRect(57,57,1086,1486);
  ctx.textAlign="center";ctx.textBaseline="middle";
  const family='"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
  const font=(size:number,bold=false)=>{ctx.font=`${bold?"bold ":""}${size}px ${family}`;};
  function lines(text:string,width:number){
    const result:string[]=[];let line="";
    for(const char of Array.from(text.replace(/\s+/g," ").trim())){
      if(line&&ctx!.measureText(line+char).width>width){result.push(line.trim());line=char;}
      else line+=char;
    }
    if(line.trim())result.push(line.trim());
    return result;
  }
  function block(text:string,top:number,height:number,size:number,color:string,bold=false,width=920){
    let wrapped:string[]=[];let actual=size;
    for(;actual>=16;actual--){font(actual,bold);wrapped=lines(text,width);if(wrapped.length*actual*1.32<=height)break;}
    ctx!.fillStyle=color;
    const lineHeight=actual*1.32;
    wrapped.forEach((line,i)=>ctx!.fillText(line,600,top+(height-wrapped.length*lineHeight)/2+(i+.5)*lineHeight,width));
  }
  ctx.fillStyle=gold;ctx.font="36px Georgia,serif";ctx.fillText(art.year+"  O U R  A W A R D S",600,143);
  // Original geometric trophy, independent of platform emoji fonts.
  ctx.strokeStyle=gold;ctx.lineWidth=9;ctx.beginPath();
  ctx.moveTo(548,220);ctx.lineTo(511,220);ctx.quadraticCurveTo(508,286,562,286);
  ctx.moveTo(652,220);ctx.lineTo(689,220);ctx.quadraticCurveTo(692,286,638,286);ctx.stroke();
  ctx.fillStyle=gold;ctx.beginPath();ctx.moveTo(543,207);ctx.lineTo(657,207);ctx.lineTo(657,248);ctx.quadraticCurveTo(657,300,607,314);ctx.lineTo(607,335);ctx.lineTo(641,335);ctx.lineTo(641,348);ctx.lineTo(559,348);ctx.lineTo(559,335);ctx.lineTo(593,335);ctx.lineTo(593,314);ctx.quadraticCurveTo(543,300,543,248);ctx.closePath();ctx.fill();
  block(art.english,366,50,28,gold);
  block(art.title,420,150,72,gold,true);
  block(art.recipient,575,95,60,ivory,true);
  block(art.moment?"수상작 · "+art.moment:"",675,100,34,gold);
  let messageTop=800,messageHeight=490;
  if(art.imageUrl){
    const response=await fetch(art.imageUrl,{cache:"no-store",credentials:"same-origin"});
    if(!response.ok)throw Error("Photo unavailable");
    const bitmap=await createImageBitmap(await response.blob());
    try{
      const scale=Math.min(790/bitmap.width,310/bitmap.height);
      const w=bitmap.width*scale,h=bitmap.height*scale;
      ctx.drawImage(bitmap,600-w/2,790+(310-h)/2,w,h);
    }finally{bitmap.close();}
    messageTop=1130;messageHeight=230;
  }
  ctx.strokeStyle="#77603a";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(190,messageTop-12);ctx.lineTo(1010,messageTop-12);ctx.stroke();
  block(art.message,messageTop,messageHeight,42,ivory);
  block(art.date,1370,42,30,gold);
  block("수여자 "+art.giver,1425,75,35,gold);
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error("PNG unavailable")),"image/png"));
}

export function CertificateDownload({art}:{art:CertificateArt}){
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  async function download(){
    setBusy(true);setError("");
    try{
      const blob=await renderPng(art);
      const url=URL.createObjectURL(blob);
      const link=document.createElement("a");
      link.href=url;link.download=`OUR-AWARDS-${art.year}-${art.english.replaceAll(" ","-")}.png`;
      document.body.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
    }catch{setError("상장 이미지를 저장하지 못했어요. 사진과 로그인 상태를 확인하고 다시 시도해 주세요.");}
    finally{setBusy(false);}
  }
  return <div><button type="button" onClick={download} disabled={busy} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-gold text-sm text-champagne disabled:opacity-50"><Download size={16}/>{busy?"이미지 생성 중…":"상장 PNG 다운로드"}</button>{error&&<p className="mt-2 text-xs text-danger" role="alert">{error}</p>}</div>;
}
