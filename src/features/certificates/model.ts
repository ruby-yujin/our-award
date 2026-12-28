import { z } from "zod";
import { awardImageUrl,type ImageVariant } from "../../lib/media/image-variant";
export const certificateCategories = [
  {key:"funny",title:"올해의 웃음상",english:"BEST COMEDY"},
  {key:"admiration",title:"올해의 비주얼상",english:"BEST VISUAL"},
  {key:"gratitude",title:"올해의 감사상",english:"BEST GRATITUDE"},
  {key:"happiness",title:"올해의 행복상",english:"BEST MOMENT"},
  {key:"special",title:"특별 공로상",english:"SPECIAL AWARD"},
] as const;
export type Category = typeof certificateCategories[number];
export type Candidate = {id:string;rank:number;title:string;reason:string;updated_at:string;image_ready:boolean};
export type Certificate = {id:string;author_id:string;category_key:string;entry_id:string|null;source_updated_at:string|null;award_title:string;source_title:string|null;message:string;giver_name:string;recipient_name:string;updated_at:string};
export type CertificateArt = {year:number;date:string;title:string;english:string;recipient:string;giver:string;moment?:string;message:string;imageUrl?:string};
export type SaveState = {error?:string;message?:string};
export const certificateInput = z.object({
  eventId:z.uuid(),category:z.enum(["funny","admiration","gratitude","happiness","special"]),
  entryId:z.uuid().nullable(),sourceUpdatedAt:z.iso.datetime({offset:true}).nullable(),
  title:z.string().trim().max(80),message:z.string().trim().min(1).max(300),
}).superRefine((v,ctx)=>{
  if(v.category==="special"?(!v.title||v.entryId!==null||v.sourceUpdatedAt!==null):(!v.entryId||!v.sourceUpdatedAt))
    ctx.addIssue({code:"custom",message:"수상작 또는 특별상 제목을 확인해 주세요."});
});
export function currentSource(cert:Certificate,candidates:Candidate[]){
  return candidates.find(e=>e.id===cert.entry_id && e.updated_at===cert.source_updated_at);
}
export function validCertificate(cert:Certificate,candidates:Candidate[]){
  return cert.category_key==="special"||!!currentSource(cert,candidates);
}
export function imageUrl(entry?:Candidate,variant:ImageVariant="original"){
  return entry?.image_ready?awardImageUrl(entry.id,entry.updated_at,variant):undefined;
}
