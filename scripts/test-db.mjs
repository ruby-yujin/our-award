import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const db=new PGlite();
// PostgreSQL engine with minimal Auth/Storage fixtures, not a full Supabase stack.
const root=fileURLToPath(new URL('../', import.meta.url));
try {
 await db.exec(`
 create role anon nologin; create role authenticated nologin;
 create schema auth; create schema storage;
 grant usage on schema public,auth,storage to anon,authenticated;
 create table auth.users(id uuid primary key,email text);
 create function auth.uid() returns uuid language sql stable as \$\$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid\$\$;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text references storage.buckets(id),name text);
 alter table storage.objects enable row level security;
 grant select,insert,update,delete on storage.objects to authenticated,anon;
 `);
 for (const f of fs.readdirSync(root+'/supabase/migrations').sort()) {
   await db.exec(fs.readFileSync(root+'/supabase/migrations/'+f,'utf8'));
   console.log('PASS migration:',f);
 }
 await db.exec(fs.readFileSync(root+'/supabase/tests/rls_onboarding.sql','utf8'));
 console.log('PASS onboarding and RLS assertions (PGlite, simulated Supabase schemas)');
 await db.exec(fs.readFileSync(root+'/supabase/tests/rls_awards.sql','utf8'));
 console.log('PASS P1 award writes and reveal policy assertions');
 await db.exec(fs.readFileSync(root+'/supabase/tests/rls_certificates.sql','utf8'));
 console.log('PASS P2 certificate writes, revision and reveal policy assertions');
 await db.exec(fs.readFileSync(root+'/supabase/tests/rls_goals_letters.sql','utf8'));
 console.log('PASS P3 goals and letter reveal policy assertions');
 await db.exec(fs.readFileSync(root+'/supabase/tests/rls_new_year_awards.sql','utf8'));
 console.log('PASS new year award record, image and reveal RLS assertions');
 await db.exec(fs.readFileSync(root+'/supabase/tests/rls_new_year_goal_photo.sql','utf8'));
 console.log('PASS new year goal photo only, replacement and privacy assertions');
} catch(e){ console.error(e);process.exitCode=1; }
finally{await db.close();}
