// Run only with two dedicated, newly created email/password test users.
// All DB writes use actual signed-in users and existing RLS/RPC; no secret key.
import { createClient } from "@supabase/supabase-js";
const names=["NEXT_PUBLIC_SUPABASE_URL","NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY","DEV_MASTER_EMAIL","DEV_MASTER_PASSWORD","DEV_PARTNER_EMAIL","DEV_PARTNER_PASSWORD"];
const env=process.env;
if(!process.argv.includes("--confirm-fixture") || env.ENABLE_DEV_LOGIN!=="true" || names.some(n=>!env[n])) {
  console.error("Set dedicated fixture credentials in .env.development.local and pass --confirm-fixture.");
  process.exit(1);
}
if(env.DEV_MASTER_EMAIL.toLowerCase()===env.DEV_PARTNER_EMAIL.toLowerCase())throw Error("Two different test accounts required.");
const label="OUR AWARDS DEV FIXTURE";
const client=()=>createClient(env.NEXT_PUBLIC_SUPABASE_URL,env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const checked=async(p,step)=>{const r=await p;if(r.error)throw Error(step+": "+r.error.message);return r.data;};
const login=async(role)=>{
  const db=client(),d=await checked(db.auth.signInWithPassword({email:env[`DEV_${role}_EMAIL`],password:env[`DEV_${role}_PASSWORD`]}),"test login "+role);
  if(!d.user||!d.user.identities?.some(i=>i.provider==="email"))throw Error("Email fixture accounts required.");
  const id=d.user.id;
  const profile=await checked(db.from("profiles").select("nickname").eq("user_id",id).maybeSingle(),"profile");
  const member=await checked(db.from("couple_members").select("couple_id,slot").eq("user_id",id).maybeSingle(),"member");
  if(profile&&profile.nickname!==role)throw Error("Refusing to modify existing non-fixture profile");
  if(member){
    const c=await checked(db.from("couples").select("name,created_by").eq("id",member.couple_id).single(),"couple");
    if(c.name!==label)throw Error("Refusing to modify non-fixture couple");
    return {db,id,member,c};
  }
  return {db,id,member};
};
try {
  const master=await login("MASTER"),partner=await login("PARTNER");
  if(partner.member&&(!master.member||partner.member.couple_id!==master.member.couple_id))throw Error("Fixture memberships differ");
  if(master.member&&(master.member.slot!==1||master.c.created_by!==master.id))throw Error("Fixture owner mismatch");
  if(master.member){
    const m=await checked(master.db.from("couple_members").select("user_id").eq("couple_id",master.member.couple_id),"fixture members");
    if(m.some(v=>v.user_id!==master.id&&v.user_id!==partner.id))throw Error("Unexpected member; stopping");
  }
  await checked(master.db.rpc("bootstrap_profile",{p_nickname:"MASTER"}),"master profile");
  await checked(partner.db.rpc("bootstrap_profile",{p_nickname:"PARTNER"}),"partner profile");
  const cid=master.member?.couple_id??await checked(master.db.rpc("create_couple",{p_name:label}),"couple creation");
  if(!partner.member){
    const invite=await checked(master.db.rpc("issue_invite",{p_couple_id:cid}),"issue invite");
    const joined=await checked(partner.db.rpc("accept_invite",{p_secret:invite[0].code}),"join invite");
    if(joined[0]?.status!=="OK")throw Error("Join failed: "+joined[0]?.status);
  }
  const year=Number(new Intl.DateTimeFormat("en",{year:"numeric",timeZone:"Asia/Seoul"}).format(new Date()));
  const events=await checked(master.db.from("events").select("id,reveal_at").eq("couple_id",cid).eq("season_year",year),"existing event");
  if(!events.length){
    await checked(master.db.rpc("create_event",{p_couple_id:cid,p_season_year:year,p_name:`${year} OUR AWARDS TEST`,p_reveal_at:new Date(Date.now()+7*86400000).toISOString(),p_timezone:"Asia/Seoul"}),"test event");
  }
  console.log("PASS: dedicated test couple and event ready. No credentials printed.");
} catch(e){console.error(e.message);process.exitCode=1;}
