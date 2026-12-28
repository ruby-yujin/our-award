// Repeatable anonymous HTTP timings, with connection reuse. No secrets or cookies.
// Usage: node scripts/measure-public.mjs https://our-award.vercel.app
import { spawnSync } from "node:child_process";
const base=new URL(process.argv[2]??"https://our-award.vercel.app");
if(!["https:","http:"].includes(base.protocol)||base.username||base.password||base.search||base.hash)throw Error("Invalid origin");
const paths=["/terms","/login","/terms","/home","/awards","/hall-of-fame","/login","/privacy"];
const args=["-sS","--max-time","20","-w","%{url_effective} code=%{http_code} tls=%{time_appconnect} first=%{time_starttransfer} total=%{time_total} bytes=%{size_download} connects=%{num_connects}\\n"];
for(const path of paths)args.push("-o","/dev/null",new URL(path,base).toString());
const res=spawnSync("curl",args,{stdio:"inherit"});
process.exitCode=res.status??1;
