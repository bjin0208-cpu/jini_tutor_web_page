import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const { PGlite } = await import(pathToFileURL(process.argv[2]).href);
const db = new PGlite();
const admin = '25200460-6cf9-4a82-8179-36218a6a166a';
const member = '00000000-0000-4000-8000-000000000002'; // Local test identity only.
const sql = readFileSync(new URL('./001_create_tables_rls_and_admin.sql', import.meta.url), 'utf8');
await db.exec(`create role anon; create role authenticated;
create schema auth; create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as
$$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth, public to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;`);
// The real target is never contacted. Only this disposable in-memory database is used.
await assert.rejects(db.exec(sql), /administrator UID is missing/);
await db.exec('rollback');
assert.equal((await db.query("select to_regclass('public.courses') as name")).rows[0].name, null);
await db.query('insert into auth.users values ($1),($2)', [admin, member]);
await db.exec(sql);
const tables=['site_content','courses','faqs','reviews'];
assert.equal((await db.query("select count(*)::int as n from pg_class join pg_namespace on pg_namespace.oid=relnamespace where nspname='public' and relrowsecurity")).rows[0].n,5);
assert.equal((await db.query("select count(*)::int as n from pg_policies where schemaname='public'")).rows[0].n,21);
const rows={
 site_content:{key:'validation',value:{text:'local only'}},
 courses:{title:'local only',category:'ai',category_name:'local only',regular_price:1,course_type:'online',type_name:'local only'},
 faqs:{question:'local only',answer:'local only'},
 reviews:{author_name:'local only',course_name:'local only',review_date:'2026-09-24',rating:5,content:'local only'}
};
async function insert(table,visible,key='validation'){
 const row={...rows[table],visible,created_at:'2000-01-01T00:00:00Z',updated_at:'2000-01-01T00:00:00Z'};
 if(table==='site_content') row.key=key;
 const entries=Object.entries(row);
 return db.query(`insert into public.${table} (${entries.map(([k])=>k).join(',')}) values (${entries.map((_,i)=>'$'+(i+1)).join(',')}) returning *`,entries.map(([,v])=>v));
}
for(const table of tables){await insert(table,true,'visible');await insert(table,false,'hidden');}
async function as(role,uid,fn){
 await db.exec('begin');
 try { await db.exec(`set local role ${role}`); await db.query("select set_config('request.jwt.claim.sub',$1,true)",[uid]);return await fn();}
 finally {await db.exec('rollback');}
}
for(const [role,uid] of [['anon',''],['authenticated',member]]){
 for(const table of tables){
  await as(role,uid,async()=>assert.equal((await db.query(`select * from public.${table}`)).rows.length,1));
  await assert.rejects(as(role,uid,()=>insert(table,false,'new')));
  for(const op of ['update','delete']){
   const command=op==='update'?`update public.${table} set visible=false returning *`:`delete from public.${table} returning *`;
   if(role==='anon') await assert.rejects(as(role,uid,()=>db.query(command)));
   else await as(role,uid,async()=>assert.equal((await db.query(command)).rows.length,0));
  }
 }
}
for(const table of tables){
 await as('authenticated',admin,async()=>{
  assert.equal((await db.query(`select * from public.${table}`)).rows.length,2);
  await insert(table,false,'new');
  const updated=(await db.query(`update public.${table} set visible=false returning created_at,updated_at`)).rows;
  assert.equal(updated.length,3);
  for(const row of updated){assert.equal(new Date(row.created_at).getUTCFullYear(),2000);assert.ok(new Date(row.updated_at)>new Date(row.created_at));}
  assert.equal((await db.query(`delete from public.${table} returning *`)).rows.length,3);
 });
}
for(const uid of [member,admin]){
 await as('authenticated',uid,async()=>assert.equal((await db.query('select * from public.admin_users')).rows.length,uid===admin?1:0));
 for(const command of [`insert into public.admin_users(user_id) values ('${member}')`,`update public.admin_users set user_id='${member}'`,`delete from public.admin_users`]) await assert.rejects(as('authenticated',uid,()=>db.exec(command)));
}
await assert.rejects(db.exec(sql),/Existing public.admin_users detected/);
await db.exec('rollback');
assert.equal((await db.query('select count(*)::int as n from public.courses')).rows[0].n,2);
console.log('PASS: SQL syntax, 5 RLS tables, 21 policies, admin bootstrap, visible-only reads, unauthorized writes blocked, administrator CRUD, membership escalation blocked, timestamps, missing UID rollback and repeat-execution protection. Local in-memory DB only.');
await db.close();
