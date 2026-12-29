import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
export const dynamic="force-dynamic";
export const runtime="nodejs";
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'"};
const notFound=()=>new Response(null,{status:404,headers});
export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  if(!z.uuid().safeParse(id).success)return notFound();
  const db=await createClient();
  const {data:{user},error:authError}=await db.auth.getUser();
  if(authError||!user)return notFound();
  const {data,error}=await db.from("new_year_goal_photos").select("image_path").eq("id",id).maybeSingle();
  if(error||!data?.image_path)return notFound();
  const download=await db.storage.from("our-awards-media").download(data.image_path);
  if(download.error||!download.data)return notFound();
  return new Response(download.data,{headers:{...headers,"Content-Type":"image/webp"}});
}
