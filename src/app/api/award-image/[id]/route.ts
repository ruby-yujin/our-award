import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
export const dynamic="force-dynamic";
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  if(!z.uuid().safeParse(id).success)return new Response(null,{status:404});
  const db=await createClient();
  const {data:{user},error:authError}=await db.auth.getUser();
  if(authError||!user)return new Response(null,{status:404});
  const {data,error}=await db.from("award_entries").select("id,submission_id,image_ready,image_path").eq("id",id).maybeSingle();
  if(error||!data?.image_ready)return new Response(null,{status:404});
  const path=data.image_path??`award/${data.submission_id}/${data.id}.webp`;
  // Download with caller JWT, not privileged credentials; storage policy is checked again.
  const download=await db.storage.from("our-awards-media").download(path);
  if(download.error||!download.data)return new Response(null,{status:404});
  return new Response(download.data,{headers:{"Content-Type":"image/webp","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'"}});
}
