import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {parse} from '@babel/parser';
import {coursesData,faqsData,reviewsData} from '../../src/data/courses.js';
const base='supabase/migration/';
const old=JSON.parse(readFileSync('supabase/drafts/legacy-data.snapshot.json','utf8'));
assert.deepEqual(old.courses,coursesData);assert.deepEqual(old.faqs,faqsData);assert.deepEqual(old.reviews,reviewsData);
const components=['Hero','FreeSampleBanner','AlbumGrid','InstructorSection','MarqueeReviews','FaqSection','CtaSection','Footer'];
const sources=Object.fromEntries(components.map(name=>[name,readFileSync(`src/components/${name}.jsx`,'utf8')]));
const textOf=n=>n.type==='JSXText'?n.value.replace(/\s+/g,' ').trim():n.type==='JSXElement'?(n.openingElement.name.name==='br'?'\n':n.children.map(textOf).filter(Boolean).join(' ')):'';
const trees=Object.fromEntries(components.map(name=>[name,parse(sources[name],{sourceType:'module',plugins:['jsx']})]));
function find(name,predicate){const result=[];function walk(n){if(!n||typeof n!=='object')return;if(predicate(n))result.push(n);for(const [key,value] of Object.entries(n)){if(['loc','start','end'].includes(key))continue;if(Array.isArray(value))value.forEach(walk);else if(value&&typeof value==='object')walk(value);}}walk(trees[name]);return result;}
function tag(name,t){return find(name,n=>n.type==='JSXElement'&&n.openingElement.name.name===t).map(textOf).filter(Boolean);}
function must(name,value){assert.ok(sources[name].includes(value),`Source missing ${name}: ${value}`);return value;}
const content={
 hero:{background_image:'/images/hero-bg.png',title_image:'/images/hero-title-gold.png',title_image_alt:must('Hero','마음속에 묻어둔 꿈, 아직 그대로인가요? 지금 다시 꺼내보세요. 취미 생활부터 자격증 취득까지, 당신의 새로운 도전을 함께합니다.'),primary_button_text:tag('Hero','button')[0],primary_button_link:'#courses',primary_button_action:'scroll_courses',secondary_button_text:tag('Hero','button')[1],secondary_button_link:null,secondary_button_action:'open_sample'},
 membership:{title:tag('FreeSampleBanner','h3')[0],description:tag('FreeSampleBanner','p')[0],badge:must('FreeSampleBanner','SPECIAL MEMBERSHIP PASS'),price:49000,product_title:must('FreeSampleBanner','지니튜터클래스 1개월 전 과목 무제한 자유 이용권'),buttons:tag('FreeSampleBanner','button'),button_actions:['open_payment','open_sample'],notices:[must('FreeSampleBanner','의무 자동결제 없음 (직접 연장)'),must('FreeSampleBanner','전자책 PDF 가이드 수강 시 무료')]},
 courses_section:{title:tag('AlbumGrid','h2')[0],description:tag('AlbumGrid','p')[0],badge:must('AlbumGrid','NAVER BLOG ALBUM GRID STYLE')},
 instructor_section:{title:tag('InstructorSection','h2')[0],description:tag('InstructorSection','p')[0],badge:must('InstructorSection','VERIFIED INSTRUCTOR & CREDENTIALS'),profile_label:'JINI TUTOR',verified_label:'VERIFIED ★',specialty:must('InstructorSection','실용 지식 & AI 디렉팅 메인 강사'),statistics:[{value:'3,400+ 명',label:'누적 수강생'},{value:'120+ 회',label:'기업/기관 출강'},{value:'4.98 / 5.0',label:'평균 강의 평점'}],credentials_title:tag('InstructorSection','h4')[0],assurance_title:tag('InstructorSection','h5')[0],assurance_description:must('InstructorSection','온라인 강의는 첫 강 시청 전까지 조건 없이 100% 환불해 드립니다.')},
 reviews_section:{title:tag('MarqueeReviews','h2')[0],description:tag('MarqueeReviews','p')[0],badge:must('MarqueeReviews','REAL STUDENT OUTCOMES & REVIEWS')},
 faq_section:{title:tag('FaqSection','h2')[0],description:tag('FaqSection','p')[0],badge:must('FaqSection','FREQUENTLY ASKED QUESTIONS'),notice:must('FaqSection','더 궁금하신 점이 있다면 언제든 1:1 상담 카카오톡 채널로 문의주세요!'),kakao_link:null},
 cta:{title:tag('CtaSection','h2')[0],description:tag('CtaSection','p')[0],badge:must('CtaSection','START LEARNING TODAY'),buttons:tag('CtaSection','button'),button_actions:['scroll_courses','open_payment'],primary_button_link:'#courses',secondary_button_link:null,product_title:must('CtaSection','지니튜터클래스 1개월 무제한 자유 이용권'),price:49000},
 footer:{brand:must('Footer','지니튜터클래스'),description:tag('Footer','p')[0],business_name:must('Footer','지니튜터클래스 (jinitutorclass)'),representative:must('Footer','지니 튜터'),business_number:must('Footer','사업자등록 준비 중'),address:must('Footer','서울특별시 강남구 테헤란로 지니튜터 스튜디오'),email:must('Footer','contact@jinitutorclass.com'),commerce_registration:must('Footer','신고 예정'),policy_title:tag('Footer','h4')[0],buttons:tag('Footer','button'),button_actions:['open_refund','open_refund','open_refund'],terms_link:null,privacy_link:null,refund_title:tag('Footer','h5')[0],refund_description:tag('Footer','p')[1],copyright:must('Footer','© 2026 지니튜터클래스 (jinitutorclass). All rights reserved.'),design_credit:must('Footer','Designed with 3D Crystal Glassmorphism Aesthetic')},
 instructor_info:old.instructorInfo,categories:old.categories
};
const payload={
 courses:old.courses.map((c,i)=>({legacy_id:c.id,title:c.title,category:c.category,category_name:c.categoryName,regular_price:c.price,sale_price:c.discountPrice,description:c.description,key_points:c.features,student_count:c.studentsCount,rating:c.rating,course_type:c.type,type_name:c.typeName,instructor:c.instructor,reviews_count:c.reviewsCount,is_best:c.isBest,pass_available:c.passAvailable,thumbnail_url:c.thumbnail,preview_video_url:c.sampleVideoUrl,preview_link:null,enroll_link:null,visible:true,display_order:i})),
 faqs:old.faqs.map((f,i)=>({legacy_id:i+1,question:f.q,answer:f.a,visible:true,display_order:i})),
 reviews:old.reviews.map((r,i)=>({legacy_id:r.id,author_name:r.name,course_name:r.course,review_date:r.date.replaceAll('.','-'),rating:r.rating,content:r.comment,author_description:null,highlight_tag:r.tag,photo_url:r.photoUrl??null,admin_reply:r.adminReply??null,visible:true,display_order:i})),
 site_content:Object.entries(content).map(([key,value])=>({key,value,visible:true}))
};
writeFileSync(base+'source-components.snapshot.json',JSON.stringify({sha256:Object.fromEntries(Object.entries(sources).map(([k,v])=>[k,createHash('sha256').update(v).digest('hex')])),sources},null,2));
writeFileSync(base+'expected-data.json',JSON.stringify(payload,null,2));
let sql='-- Approved scope: insert original content only; never update/delete existing rows.\nbegin;\nlock table public.courses, public.faqs, public.reviews, public.site_content in share row exclusive mode;\ndo $migration$\ndeclare payload jsonb := $payload$'+JSON.stringify(payload)+'$payload$::jsonb;\nexpected jsonb; actual jsonb; item jsonb; table_name text; columns_sql text; inserted_count integer;\nbegin\n';
sql+=`if not exists(select 1 from public.admin_users where user_id='25200460-6cf9-4a82-8179-36218a6a166a'::uuid) then raise exception 'Expected admin missing'; end if;\n`;
for(const [table,rows] of Object.entries(payload)){
 const cols=Object.keys(rows[0]).join(',');const identity=table==='site_content'?'key':'legacy_id';
 sql+=`-- ${table}: conflict never overwrites; a mismatch rolls back the entire migration.\nfor item in select value from jsonb_array_elements(payload->'${table}') loop\nselect to_jsonb(t) - 'id' - 'created_at' - 'updated_at' into actual from public.${table} t where t.${identity} ${identity==='key'?"= item->>'key'":"= (item->>'legacy_id')::bigint"};\nif actual is not null and actual <> item then raise exception 'Existing ${table} content differs; no overwrite'; end if;\nend loop;\ninsert into public.${table} (${cols}) select ${cols} from jsonb_populate_recordset(null::public.${table},payload->'${table}') on conflict (${identity}) do nothing;\nfor item in select value from jsonb_array_elements(payload->'${table}') loop\nselect to_jsonb(t) - 'id' - 'created_at' - 'updated_at' into actual from public.${table} t where t.${identity} ${identity==='key'?"= item->>'key'":"= (item->>'legacy_id')::bigint"};\nif actual is distinct from item then raise exception '${table} verification failed'; end if;\nend loop;\n`;
}
sql+='end;\n$migration$;\ncommit;\nselect (select count(*) from public.courses) as courses,(select count(*) from public.faqs) as faqs,(select count(*) from public.reviews) as reviews,(select count(*) from public.site_content) as site_content;\n';
writeFileSync(base+'002_seed_original_content.sql',sql);
console.log(Object.fromEntries(Object.entries(payload).map(([k,v])=>[k,v.length])));
console.log('Prepared migration bytes: '+Buffer.byteLength(sql));
