"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAwardStorage } from "@/lib/media/award-storage";
import { sanitizeAwardImage } from "@/lib/media/award-image";
import { newYearAwardInput,type NewYearAwardState } from "./new-year-award-model";
export async function saveNewYearAward(_:NewYearAwardState,form:FormData):Promise<NewYearAwardState>{
  const db=await createClient();
  const {data:{user},error}=await db.auth.getUser();
  if(error||!user)redirect("/login");
  const parsed=newYearAwardInput.safeParse({eventId:form.get("eventId"),title:form.get("title"),recipient:form.get("recipient"),speech:form.get("speech"),intent:form.get("intent")});
  if(!parsed.success)return {error:"상장 이름, 수상자, 수상소감을 확인해 주세요."};
  const v=parsed.data;
  const progress=await db.rpc("event_progress",{p_event_id:v.eventId});
  if(progress.error||!progress.data?.[0])return {error:"시상식 접근 권한이 없어요."};
  const stat=progress.data[0];
  if(new Date(stat.server_now)>=new Date(stat.reveal_at))return {error:"공개 시각이 지나 수정할 수 없어요."};
  const check=await db.from("new_year_awards").select("id").limit(0);
  if(check.error)return {error:"새해 상장 DB 마이그레이션을 적용해 주세요."};
  let imageAction=form.get("removePhoto")==="true"?"remove":"keep";
  let imagePath:string|null=null;
  const photo=form.get("photo");
  if(photo instanceof File&&photo.size){
    try{
      const bytes=await sanitizeAwardImage(Buffer.from(await photo.arrayBuffer()));
      imagePath=`new-year-award/${v.eventId}/${user.id}/${randomUUID()}.webp`;
      const upload=await getAwardStorage().upload(imagePath,bytes,{contentType:"image/webp",upsert:false,cacheControl:"0"});
      if(upload.error)return {error:"사진을 저장하지 못했어요. 다시 시도해 주세요."};
      imageAction="replace";
    }catch{return {error:"사진을 처리하지 못했어요. JPG, PNG, WebP 파일을 다시 선택해 주세요."};}
  }
  const result=await db.rpc("save_new_year_award",{p_event_id:v.eventId,p_title:v.title,p_recipient:v.recipient,p_speech:v.speech,p_submit:v.intent==="submit",p_image_action:imageAction,p_image_path:imagePath});
  // If commit status is ambiguous, never remove a potentially referenced upload.
  if(result.error)return {error:result.error.message==="REVEALED"?"공개 시각이 지나 수정할 수 없어요.":result.error.message==="INVALID_IMAGE"?"사진을 다시 선택해 주세요.":"상장을 저장하지 못했어요. 다시 시도해 주세요."};
  revalidatePath("/goals");
  return {saved:v.intent==="submit"?"submitted":"draft",message:v.intent==="submit"?"최종 제출했어요. 공개 시각 전까지 수정할 수 있어요.":"임시 저장했어요."};
}

export async function saveNewYearGoalPhoto(form:FormData):Promise<NewYearAwardState>{
  const db=await createClient();
  const {data:{user},error}=await db.auth.getUser();
  if(error||!user)redirect("/login");
  const eventId=form.get("eventId");
  const photo=form.get("photo");
  if(typeof eventId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(eventId)||!(photo instanceof File)||!photo.size)return {error:"사진을 다시 선택해 주세요."};
  const progress=await db.rpc("event_progress",{p_event_id:eventId});
  if(progress.error||!progress.data?.[0])return {error:"시상식 접근 권한이 없어요."};
  const check=await db.from("new_year_goal_photos").select("id").limit(0);
  if(check.error)return {error:"사진 등록 기능을 준비 중입니다."};
  try{
    const bytes=await sanitizeAwardImage(Buffer.from(await photo.arrayBuffer()));
    const path=`new-year-goal/${eventId}/${user.id}/${randomUUID()}.webp`;
    const upload=await getAwardStorage().upload(path,bytes,{contentType:"image/webp",upsert:false,cacheControl:"0"});
    if(upload.error)return {error:"사진을 저장하지 못했어요. 다시 시도해 주세요."};
    const result=await db.rpc("save_new_year_goal_photo",{p_event_id:eventId,p_image_path:path});
    if(result.error)return {error:"사진을 저장하지 못했어요. 다시 시도해 주세요."};
    revalidatePath("/goals");
    return {saved:"submitted",message:"사진을 저장했어요."};
  }catch{return {error:"사진을 처리하지 못했어요. JPG, PNG, WebP 파일을 다시 선택해 주세요."};}
}
