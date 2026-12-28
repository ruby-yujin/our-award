"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { awardInputSchema, awardError, type AwardFormState } from "./validation";
import { getAwardStorage } from "@/lib/media/award-storage";
import { sanitizeAwardImage } from "@/lib/media/award-image";
import { randomUUID } from "node:crypto";

export async function saveAward(_:AwardFormState,form:FormData):Promise<AwardFormState> {
  const db=await createClient();
  const {data:{user},error}=await db.auth.getUser();
  if(error||!user) redirect("/login");
  const parsed=awardInputSchema.safeParse({
    eventId:form.get("eventId"),category:form.get("category"),intent:form.get("intent"),
    entries:[1,2,3].map(rank=>({title:form.get(`title${rank}`),reason:form.get(`reason${rank}`)})),
  });
  if(!parsed.success) return {error:parsed.error.issues[0]?.message==="TOP 3의 제목과 이유를 모두 입력해 주세요."?parsed.error.issues[0].message:"입력 내용을 확인해 주세요. 제목 80자, 이유 100자까지 저장할 수 있어요."};
  const {eventId,category,entries,intent}=parsed.data;
  // Authorize before privileged storage, and use server clock from the membership-checked RPC.
  const progress=await db.rpc("event_progress",{p_event_id:eventId});
  if(progress.error||!progress.data?.[0])return {error:awardError("NOT_MEMBER")};
  const stat=progress.data[0];
  if(new Date(stat.server_now)>=new Date(stat.reveal_at))return {error:awardError("REVEALED")};
  const changes:({image_action:"keep"|"remove"}|{image_action:"replace";image_path:string})[]=[];
  const uploaded:string[]=[];
  const prepared:{index:number;bytes:Buffer;path:string}[]=[];
  try{
    for(let i=0;i<3;i++){
      const file=form.get(`photo${i+1}`);
      const remove=form.get(`removePhoto${i+1}`)==="true";
      if(file instanceof File&&file.size){
        const bytes=await sanitizeAwardImage(Buffer.from(await file.arrayBuffer()));
        const path=`award/${eventId}/${user.id}/${randomUUID()}.webp`;
        prepared.push({index:i,bytes,path});
        changes.push({image_action:"replace",image_path:path});
      }else changes.push({image_action:remove?"remove":"keep"});
    }
    if(prepared.length){
      // Check migration before staging uploads; key never goes to client.
      const check=await db.from("award_entries").select("image_path").limit(0);
      if(check.error)return {error:"사진용 DB 마이그레이션을 먼저 적용해 주세요."};
      const storage=getAwardStorage();
      for(const item of prepared){
        const r=await storage.upload(item.path,item.bytes,{contentType:"image/webp",upsert:false,cacheControl:"0"});
        if(r.error)throw Error("UPLOAD_FAILED");
        uploaded.push(item.path);
      }
    }
  }catch(e){
    // No DB commit has been attempted yet, so removing our staging objects is safe.
    if(uploaded.length){try{await getAwardStorage().remove(uploaded);}catch{/* invisible staging objects remain private */}}
    const message=e instanceof Error?e.message:"";
    return {error:message==="STORAGE_NOT_CONFIGURED"?"서버 Storage 키를 설정해 주세요.":message.startsWith("IMAGE_")?"JPG, PNG 또는 WebP 사진을 다시 선택해 주세요.":"사진을 저장하지 못했어요. 다시 시도해 주세요."};
  }
  const result=await db.rpc("save_award_category",{p_event_id:eventId,p_category_key:category,p_entries:entries.map((entry,i)=>({...entry,...changes[i]})),p_submit:intent==="submit"});
  // Do not delete uploads on ambiguous network failure: commit may already be done.
  // Unreferenced objects stay private; garbage collection is a separate maintenance task.
  if(result.error) return {error:awardError(result.error.message,result.error.code)};
  revalidatePath("/awards");
  revalidatePath("/home");
  revalidatePath("/hall-of-fame");
  return {saved:intent==="submit"?"submitted":"draft",message:intent==="submit"?"제출 완료! 공개 시각 전까지 다시 수정할 수 있어요.":"임시 저장했어요."};
}
