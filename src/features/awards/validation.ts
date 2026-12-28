import { z } from "zod";
export const categoryKey = z.enum(["funny","admiration","gratitude","happiness"]);
export const awardEntrySchema = z.object({title:z.string().trim().max(80),reason:z.string().trim().max(100)});
export const awardInputSchema = z.object({
  eventId:z.uuid(), category:categoryKey, entries:z.array(awardEntrySchema).length(3),
  intent:z.enum(["draft","submit"])
}).superRefine((input,ctx) => {
  if(input.intent==="submit" && input.entries.some(e=>!e.title||!e.reason)) {
    ctx.addIssue({code:"custom",path:["entries"],message:"TOP 3의 제목과 이유를 모두 입력해 주세요."});
  }
});
export type AwardEntry = z.infer<typeof awardEntrySchema>;
export type AwardFormState = {error?:string; message?:string; saved?: "draft"|"submitted"};
export function awardError(message?:string,code?:string):string {
  if(code==="PGRST202") return "시상식 쓰기 DB 마이그레이션이 아직 적용되지 않았습니다.";
  switch(message) {
    case "REVEALED": return "시상식 공개 시각이 지나 더 이상 수정할 수 없어요.";
    case "NOT_MEMBER": return "이 시상식에 접근할 권한이 없습니다.";
    case "INCOMPLETE": return "TOP 3의 제목과 이유를 모두 입력해 주세요.";
    case "INVALID_IMAGE": return "이미지 정보를 확인해 주세요.";
    case "INVALID_INPUT": return "입력한 내용을 확인해 주세요.";
    default:return "저장하지 못했어요. 잠시 후 다시 시도해 주세요.";
  }
}
