"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { awardInputSchema, awardError, type AwardFormState } from "./validation";

export async function saveAward(_:AwardFormState,form:FormData):Promise<AwardFormState> {
  const db=await createClient();
  const {data:{user},error}=await db.auth.getUser();
  if(error||!user) redirect("/login");
  const parsed=awardInputSchema.safeParse({
    eventId:form.get("eventId"),category:form.get("category"),intent:form.get("intent"),
    entries:[1,2,3].map(rank=>({title:form.get(`title${rank}`),reason:form.get(`reason${rank}`)})),
  });
  if(!parsed.success) return {error:parsed.error.issues[0]?.message==="TOP 3의 제목과 이유를 모두 입력해 주세요."?parsed.error.issues[0].message:"입력 내용을 확인해 주세요. 제목 80자, 이유 300자까지 저장할 수 있어요."};
  const {eventId,category,entries,intent}=parsed.data;
  const result=await db.rpc("save_award_category",{p_event_id:eventId,p_category_key:category,p_entries:entries,p_submit:intent==="submit"});
  if(result.error) return {error:awardError(result.error.message,result.error.code)};
  revalidatePath("/awards");
  revalidatePath("/home");
  return {saved:intent==="submit"?"submitted":"draft",message:intent==="submit"?"제출 완료! 공개 시각 전까지 다시 수정할 수 있어요.":"임시 저장했어요."};
}
