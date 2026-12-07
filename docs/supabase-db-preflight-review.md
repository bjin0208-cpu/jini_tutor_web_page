# DB 생성 전 검토 결과

## 연결

.env.local 실제 값은 출력하지 않고 Vite production 환경 로드, 기존 getSupabaseClient() 초기화, Auth 설정 GET 요청 HTTP 200을 확인했다.
이 결과는 프로젝트 접근과 공개 키 수용 확인이다. 관리자 로그인, 원격 DB 객체 존재 여부, Storage 정책 실제 내용까지 검증한 것은 아니다.

## 실행 대상

supabase/review/001_create_tables_rls_and_admin.sql 파일 하나만 승인 후 SQL Editor에서 실행한다.
이전 supabase/drafts/001_schema_and_rls.sql은 보존된 초안이므로 함께 실행하지 않는다.
이번 파일은 admin_users, site_content, courses, faqs, reviews 생성 및 UID 25200460-6cf9-4a82-8179-36218a6a166a 최초 등록을 한 트랜잭션으로 처리한다.
seed, 기존 홈페이지 연결, Auth UI, Storage 변경은 포함하지 않는다.

기존 테이블/동명 함수가 있으면 사전 검사에서 중지한다. 관리자 UID가 auth.users에 없으면 중지한다.
오류 시 트랜잭션 전체가 실패한다. 재실행해 기존 객체를 수정하는 migration이 아니라 최초 1회 생성용이다.
기존 내용이 있다면 삭제하거나 DROP하지 말고 오류를 공유해 검토한다.

## RLS 검토

공개 콘텐츠 4개 테이블: anon/authenticated visible=true SELECT. admin_users에 자기 auth.uid()가 등록된 authenticated 사용자는 모든 행 SELECT 및 INSERT/UPDATE/DELETE.
admin_users: authenticated 사용자의 본인 행 SELECT만 허용. 관리자도 브라우저에서 이 테이블을 INSERT/UPDATE/DELETE할 수 없다.
관리자 자격 등록은 SQL Editor의 postgres 운영자만 수행한다. 일반 회원의 user_metadata를 신뢰하지 않으며 SECURITY DEFINER 함수는 사용하지 않는다.
updated_at 트리거는 변경 시각을 서버에서 갱신하고 created_at 변경을 막는다.
공개 SELECT와 관리자 SELECT는 기본 permissive OR 결합을 의도한다. 다른 정책이 이미 존재하는 테이블에는 적용하지 않으므로 정책 합성 충돌을 피한다.

## 로컬 검증 범위

임시 폴더에 설치한 PGlite의 로컬 메모리 PostgreSQL에서 최종 SQL 파일을 그대로 실행해 검증했다. 실제 Supabase는 변경하지 않았다.
auth.users/auth.uid 및 anon/authenticated 역할은 로컬에서 최소 재현했다. 테스트용 콘텐츠/일반 사용자 UUID는 로컬 메모리에만 존재하며 최종 SQL/seed에는 포함하지 않는다.
검증 스크립트: supabase/review/validate-local.mjs (두 번째 인수에 로컬 PGlite dist/index.js 경로 필요).

통과: SQL 문법, RLS 5개 테이블/정책 21개, 최초 관리자 등록, 비로그인/일반 회원 공개 행만 조회, 쓰기 거부, 관리자 비공개 조회 및 CRUD, 관리자 자격 임의 등록/수정/삭제 거부, timestamp 갱신, UID 누락 시 롤백, 재실행 중단 및 기존 데이터 보존.
실제 프로젝트의 상속 권한/별도 이벤트 트리거/기존 정책까지 재현한 검증은 아니다. 최종 대상 충돌 검사는 실행 파일의 사전 가드로 수행한다.

## Storage 정책 확인 방법 (변경하지 않음)

Supabase Dashboard의 Storage -> homepage-images -> Policies에서 기존 INSERT/UPDATE/DELETE 및 SELECT를 확인한다.
SQL Editor에서 다음 SELECT만 실행해도 된다. 이 조회는 정책을 수정하지 않는다.

```sql
select policyname, permissive, roles, cmd, qual as using_expression,
       with_check as check_expression
from pg_policies
where schemaname = 'storage' and tablename = 'objects'
order by policyname;

select id, public
from storage.buckets
where id = 'homepage-images';
```

전체 objects 정책을 조회해야 한다. 이름에 homepage-images가 없는 넓은 허용 정책도 이 버킷에 적용될 수 있다.
기대 조건 (괄호/SELECT auth.uid() 등의 동등한 표현은 가능):

```sql
bucket_id = 'homepage-images'
AND auth.uid() = '25200460-6cf9-4a82-8179-36218a6a166a'::uuid
```

- INSERT: WITH CHECK에 해당 조건.
- UPDATE: USING에 해당 조건, WITH CHECK에도 동일 조건. WITH CHECK가 생략된 경우 USING이 그 검사에 사용되는지 함께 확인.
- DELETE: USING에 해당 조건.
- 역할: authenticated에 적용되어야 함. public 대상이라도 UID 조건은 필요하며 다른 허용 정책까지 확인.
- SELECT: 관리자에게 해당 버킷 객체 조회가 허용되어야 함. Public 파일 다운로드와 Storage 객체 SELECT 정책은 구분.
- 다른 INSERT/UPDATE/DELETE/ALL permissive 정책이 true 또는 로그인 사용자 전체 쓰기를 허용하면 OR 결합으로 관리자 제한이 약해질 수 있음.
- restrictive 정책은 AND로 결합되므로 관리자 작업을 막을 수도 있음.

최종 생성 SQL은 storage 스키마를 전혀 변경하지 않는다. 따라서 직접적인 정책 수정/삭제 충돌은 없다.
하지만 원격 정책을 조회하지 않았으므로 현재 Storage 보안이 정확하다고 확정하지 않는다.
현재 Storage는 단일 UID, DB는 admin_users 방식이므로 향후 관리자를 추가해도 Storage 권한이 자동 확대되지 않는 점을 유지/검토한다.

## 실행 주체 및 중지 상태

현재 확보한 Publishable key는 DB DDL 실행용 관리자 권한이 아니다. Codex용 Supabase 관리 연결이나 DB 관리 자격 증명도 제공되지 않았다.
사용자가 SQL Editor에서 postgres 역할로 직접 실행하는 경로를 권장한다. Secret/service_role 키를 프런트엔드에 추가할 필요가 없다.
사용자 확인 전에는 실행하지 않는다. 이 문서는 실행 승인을 대신하지 않는다.

참고:
https://www.postgresql.org/docs/18/ddl-rowsecurity.html
https://www.postgresql.org/docs/17/sql-createpolicy.html
https://supabase.com/docs/guides/storage/security/access-control
