import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {loadEnv} from 'vite';
const env=loadEnv('production',process.cwd(),'VITE_SUPABASE_');
const expected=JSON.parse(readFileSync('supabase/migration/expected-data.json','utf8'));
const results={verified_at:new Date().toISOString(),tables:{}};
let stage='read';
try {
 for(const [table,rows] of Object.entries(expected)){
  stage=table;
  const order=table==='site_content'?'key':'legacy_id';
  const url=new URL('/rest/v1/'+table,env.VITE_SUPABASE_URL.trim());
  url.searchParams.set('select','*');url.searchParams.set('order',order+'.asc');
  const response=await fetch(url,{headers:{apikey:env.VITE_SUPABASE_PUBLISHABLE_KEY.trim(),Prefer:'count=exact'},signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw new Error('HTTP '+response.status);
  const data=await response.json();
  const cleaned=data.map(({id,created_at,updated_at,...row})=>row);
  const sorted=table==='site_content'?[...rows].sort((a,b)=>a.key.localeCompare(b.key)):rows;
  assert.deepEqual(cleaned,sorted);
  results.tables[table]={count:data.length,all_fields_match:true,public_read:true};
 }
 results.errors=[];
 writeFileSync('supabase/migration/verification-result.json',JSON.stringify(results,null,2));
 console.log(JSON.stringify(results));
} catch(e){console.log('Verification failed at '+stage+'; details withheld to avoid environment exposure. '+(e.code==='ERR_ASSERTION'?'Data mismatch.':''));process.exitCode=1;}
