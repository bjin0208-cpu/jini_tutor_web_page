# AGENTS.md — 지니튜터클래스 (→ JT WITH) 개발 에이전트 지침

이 저장소에서 작업하기 전에 아래 문서들을 먼저 확인하세요.

- 종합 인계 문서 (구조·스택·DB·인증·백로그): `docs/project-handover.md`
- JT WITH 플랫폼 확장 구조 검토: `docs/jt-with-platform-architecture.md`
- Supabase 연결 계획 및 사전 검토: `docs/supabase-connection-plan.md`, `docs/supabase-db-preflight-review.md`
- DB 이관 완료 기록: `supabase/migration/README.md`

## 핵심 작업 원칙

1. **기존 자산 보존**: 사용자 명시 승인 없이 기존 홈페이지 디자인(보라색 3D 글래스모피즘, HERO 이미지 타이틀), 기존 Supabase 5개 테이블/21개 RLS 정책, 관리자 인증 구조, 모의 결제/마이페이지 흐름을 임의로 변경·삭제하지 않습니다.
2. **보안 규칙**:
   - `.env.local` 값 및 키를 출력·기록·커밋하지 않습니다.
   - 프론트엔드에는 `sb_publishable_` 키만 허용합니다 (`service_role`/Secret 키 절대 금지).
   - 관리자 권한은 항상 서버 검증(`auth.getUser()` + `public.admin_users`)과 DB RLS로만 판정합니다.
3. **DB 마이그레이션 규칙**:
   - `supabase/review/001_create_tables_rls_and_admin.sql`과 `supabase/migration/002_seed_original_content.sql`은 이미 1회 실행 완료된 파일이므로 재실행하거나 덮어쓰지 않습니다.
   - 신규 스키마 변경은 새 번호의 SQL 파일로 작성하고 사용자 승인 후 실행합니다.
4. **Windows PowerShell 실행 명령**:
   - 시스템 스크립트 정책 때문에 PowerShell에서는 `npm` 대신 `npm.cmd`를 사용합니다.
   - 개발 서버: `npm.cmd run dev` (포트 3000)
   - 빌드 검증: `npm.cmd run build`
   - 원격 DB 공개 읽기 검증: `node supabase/migration/verify-remote.mjs`

