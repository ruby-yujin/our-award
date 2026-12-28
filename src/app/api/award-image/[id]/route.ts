import { createClient } from "@/lib/supabase/server";
import { createAwardThumbnail } from "@/lib/media/award-image";
import { parseImageVariant } from "@/lib/media/image-variant";
import { z } from "zod";
export const dynamic="force-dynamic";
export const runtime="nodejs";
const privateHeaders={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'"};
const notFound=()=>new Response(null,{status:404,headers:privateHeaders});
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  const size=parseImageVariant(new URL(request.url).searchParams.get("size"));
  if(!z.uuid().safeParse(id).success||!size)return notFound();
  const db=await createClient();
  const {data:{user},error:authError}=await db.auth.getUser();
  if(authError||!user)return notFound();
  const {data,error}=await db.from("award_entries").select("id,submission_id,image_ready,image_path").eq("id",id).maybeSingle();
  if(error||!data?.image_ready)return notFound();
  const path=data.image_path??`award/${data.submission_id}/${data.id}.webp`;
  // Same authenticated Storage download and RLS checks for every variant.
  const download=await db.storage.from("our-awards-media").download(path);
  if(download.error||!download.data)return notFound();
  if(size==="original")return new Response(download.data,{headers:{...privateHeaders,"Content-Type":"image/webp"}});
  try{
    const image=await createAwardThumbnail(Buffer.from(await download.data.arrayBuffer()),size);
    return new Response(new Uint8Array(image),{headers:{...privateHeaders,"Content-Type":"image/webp"}});
  }catch{return notFound();}
}
