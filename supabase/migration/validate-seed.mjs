import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const {PGlite}=await import(pathToFileURL(process.argv[2]).href);
const db=new PGlite();
await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;grant usage on schema auth,public to anon,authenticated;grant execute on function auth.uid() to anon,authenticated;insert into auth.users values ('25200460-6cf9-4a82-8179-36218a6a166a');`);
await db.exec(readFileSync('supabase/review/001_create_tables_rls_and_admin.sql','utf8'));
const seed=readFileSync('supabase/migration/002_seed_original_content.sql','utf8');
await db.exec(seed);await db.exec(seed);
const expected=JSON.parse(readFileSync('supabase/migration/expected-data.json','utf8'));
for(const [table,rows] of Object.entries(expected)){
 const result=(await db.query(`select to_jsonb(t)-'id'-'created_at'-'updated_at' as row from public.${table} t order by ${table==='site_content'?'key':'legacy_id'}`)).rows.map(x=>x.row);
 assert.deepEqual(result,table==='site_content'?[...rows].sort((a,b)=>a.key.localeCompare(b.key)):rows);
}
await db.exec("update public.courses set title='LOCAL CONFLICT TEST' where legacy_id=1");
await assert.rejects(db.exec(seed),/Existing courses content differs/);await db.exec('rollback');
assert.equal((await db.query('select title from public.courses where legacy_id=1')).rows[0].title,'LOCAL CONFLICT TEST');
console.log('PASS local SQL syntax, all mapped fields, duplicate-safe repeat, conflicting data retained and transaction aborted. No remote writes.');
await db.close();
