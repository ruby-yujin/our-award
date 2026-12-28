import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getPublicSupabaseEnv } from "@/lib/supabase/env";
import { getVerifiedUser } from "@/lib/supabase/verified-user";

async function authenticated(){
  if(!getPublicSupabaseEnv())redirect("/login");
  const {db,user}=await getVerifiedUser();
  if(!user)redirect("/login");
  return {db,user};
}

export const requireMembership=cache(async()=>{
  const {db,user}=await authenticated();
  const {data,error}=await db.from("couple_members").select("couple_id").eq("user_id",user.id).maybeSingle();
  if(error)throw Error("커플 연결 정보를 조회하지 못했습니다.");
  if(!data)redirect("/onboarding");
  return {db,user,coupleId:data.couple_id as string};
});

// Start at the unique, indexed caller membership. A nested PostgREST query retrieves
// the same restricted couple, members and event list in a single round-trip.
// No privileged client, no public caching and no partner answers in this query.
export const requireCoupleContext=cache(async()=>{
  const {db,user}=await authenticated();
  const result=await db.from("couple_members").select("couple_id,couples!couple_members_couple_id_fkey(id,name,created_by,couple_members!couple_members_couple_id_fkey(user_id,slot,profiles(nickname)),events(id,season_year,name,reveal_at))").eq("user_id",user.id).maybeSingle();
  if(result.error)throw Error("우리 공간의 정보를 읽지 못했습니다.");
  if(!result.data)redirect("/onboarding");
  const related=result.data.couples;
  const record=Array.isArray(related)?related[0]:related;
  if(!record)throw Error("우리 공간의 정보를 읽지 못했습니다.");
  const {couple_members,events,...couple}=record;
  return {db,user,coupleId:couple.id as string,couple,
    members:[...couple_members].sort((a,b)=>a.slot-b.slot),
    events:[...events].sort((a,b)=>b.season_year-a.season_year)};
});
