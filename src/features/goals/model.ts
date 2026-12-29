import { z } from "zod";
export type Goal={id:string;author_id:string;kind:"shared"|"personal";title:string;target_date:string|null;completed_at:string|null;created_at:string};
export type Letter={id:string;author_id:string;body:string;state:"draft"|"submitted";updated_at:string};
export type GoalState={error?:string;message?:string};
const uuid=z.uuid();
const title=z.string().trim().min(1).max(100);
const date=z.iso.date().nullable();
export const goalInput=z.discriminatedUnion("operation",[
  z.object({operation:z.literal("create"),eventId:uuid,kind:z.enum(["shared","personal"]),title,targetDate:date}),
  z.object({operation:z.literal("edit"),eventId:uuid,goalId:uuid,title,targetDate:date}),
  z.object({operation:z.literal("complete"),eventId:uuid,goalId:uuid,completed:z.boolean()}),
  z.object({operation:z.literal("delete"),eventId:uuid,goalId:uuid}),
]);
export const letterInput=z.object({eventId:uuid,body:z.string().trim().max(600),intent:z.enum(["draft","submit"])}).refine(v=>v.intent==="draft"||v.body.length>0,{message:"편지 내용을 입력해 주세요."});
export function canEditGoal(goal:Goal,userId:string){return goal.kind==="shared"||goal.author_id===userId;}
export function goalProgress(goals:Goal[]){
  const completed=goals.filter(g=>g.completed_at!==null).length;
  return {completed,total:goals.length,percent:goals.length?Math.round(completed/goals.length*100):0};
}
export function goalError(message?:string,code?:string):string{
  if(code==="PGRST202")return "새해 목표용 DB 마이그레이션을 적용해 주세요.";
  switch(message){
    case "INVALID_GOAL_YEAR":return "시상식의 다음 연도에 해당하는 날짜를 선택해 주세요.";
    case "INVALID_INPUT":return "입력 내용을 확인해 주세요.";
    case "GOAL_LIMIT":return "목표는 유형별 최대 30개까지 등록할 수 있어요.";
    case "NOT_MEMBER":case "NOT_ALLOWED":return "이 작업을 수행할 권한이 없어요.";
    case "REVEALED":return "시상식 공개 시각이 지나 편지를 수정할 수 없어요.";
    case "PARTNER_REQUIRED":return "먼저 상대방을 초대해 주세요.";
    default:return "저장하지 못했어요. 잠시 후 다시 시도해 주세요.";
  }
}
