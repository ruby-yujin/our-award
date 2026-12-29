"use server";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { goalInput,goalError,letterInput,type GoalState } from "./model";
async function authenticated(){
  const db=await createClient();
  const {data:{user},error}=await db.auth.getUser();
  if(error||!user)redirect("/login");
  return db;
}
export async function saveGoal(_:GoalState,form:FormData):Promise<GoalState>{
  const db=await authenticated();
  const completedRaw=form.get("completed");
  const parsed=goalInput.safeParse({
    eventId:form.get("eventId"),operation:form.get("operation"),goalId:form.get("goalId"),
    kind:form.get("kind"),title:form.get("title"),targetDate:form.get("targetDate")||null,
    completed:completedRaw==="true"?true:completedRaw==="false"?false:null,
  });
  if(!parsed.success)return {error:"목표명과 날짜를 확인해 주세요. 제목은 100자까지 입력할 수 있습니다."};
  const v=parsed.data;
  const {error}=await db.rpc("mutate_goal",{
    p_event_id:v.eventId,p_operation:v.operation,p_goal_id:"goalId" in v?v.goalId:null,
    p_kind:"kind" in v?v.kind:null,p_title:"title" in v?v.title:null,p_target_date:"targetDate" in v?v.targetDate:null,
    p_completed:"completed" in v?v.completed:null,
  });
  if(error)return {error:goalError(error.message,error.code)};
  revalidatePath("/goals");
  return {message:v.operation==="delete"?"목표를 삭제했어요.":v.operation==="complete"?"목표 상태를 변경했어요.":"목표를 저장했어요."};
}
export async function saveLetter(_:GoalState,form:FormData):Promise<GoalState>{
  const db=await authenticated();
  const parsed=letterInput.safeParse({eventId:form.get("eventId"),body:form.get("body"),intent:form.get("intent")});
  if(!parsed.success)return {error:"편지 내용을 확인해 주세요. 최대 600자까지 작성할 수 있어요."};
  const v=parsed.data;
  const {error}=await db.rpc("save_new_year_letter",{p_event_id:v.eventId,p_body:v.body,p_submit:v.intent==="submit"});
  if(error)return {error:goalError(error.message,error.code)};
  revalidatePath("/goals");
  return {message:v.intent==="submit"?"편지를 최종 제출했어요. 공개 시각 전까지 수정할 수 있어요.":"편지를 임시 저장했어요."};
}
