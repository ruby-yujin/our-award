"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { certificateInput,type SaveState } from "./model";
export async function saveCertificate(_:SaveState,form:FormData):Promise<SaveState>{
  const db=await createClient();
  const {data:{user},error}=await db.auth.getUser();
  if(error||!user)redirect("/login");
  const parsed=certificateInput.safeParse({
    eventId:form.get("eventId"),category:form.get("category"),
    entryId:form.get("entryId")||null,sourceUpdatedAt:form.get("sourceUpdatedAt")||null,
    title:form.get("title")??"",message:form.get("message"),
  });
  if(!parsed.success)return {error:"수상작과 상장 문구를 확인해 주세요. 특별상 제목 80자, 문구 300자까지 입력할 수 있어요."};
  const v=parsed.data;
  const {error:err}=await db.rpc("save_award_certificate",{
    p_event_id:v.eventId,p_category_key:v.category,p_entry_id:v.entryId,
    p_source_updated_at:v.sourceUpdatedAt,p_title:v.title,p_message:v.message,
  });
  if(err)return {error:err.message==="INVALID_SOURCE"?"시상식 답변이 변경되었어요. 최종 제출 후 다시 수상작을 선택해 주세요.":err.message==="NOT_MEMBER"?"접근할 권한이 없습니다.":err.message==="PARTNER_REQUIRED"?"먼저 상대방을 초대해 주세요.":err.code==="PGRST202"?"상장 DB 마이그레이션을 적용해 주세요.":"상장을 저장하지 못했어요. 다시 시도해 주세요."};
  revalidatePath("/hall-of-fame");
  return {message:"상장을 저장했어요."};
}
