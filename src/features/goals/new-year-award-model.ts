import { z } from "zod";
export const newYearAwardInput=z.object({
  eventId:z.uuid(),
  title:z.string().trim().max(80),
  recipient:z.string().trim().max(40),
  speech:z.string().trim().max(300),
  intent:z.enum(["draft","submit"]),
}).refine(v=>v.intent==="draft"||!!(v.title&&v.recipient&&v.speech),{message:"상장 이름, 수상자, 수상소감을 모두 입력해 주세요."});
export type NewYearAward={id:string;author_id:string;title:string;recipient:string;speech:string;image_path:string|null;state:"draft"|"submitted";updated_at:string};
export type NewYearAwardState={saved?:"draft"|"submitted";error?:string;message?:string};
export function newYearAwardImageUrl(award?:Pick<NewYearAward,"id"|"image_path"|"updated_at">){
  return award?.image_path?"/api/new-year-award-image/"+award.id+"?v="+encodeURIComponent(award.updated_at):undefined;
}
