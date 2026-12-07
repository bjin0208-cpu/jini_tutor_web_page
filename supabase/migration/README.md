# 원본 콘텐츠 이관 완료 및 다음 연결 단계 준비

- 대상: JiniTutorWeb
- 실행: 2026-09-24 KST, 로그인된 Supabase Dashboard SQL Editor를 통한 사용자 승인 범위 이관.
- 실제 DB 사전 조회: admin_users/courses/faqs/reviews/site_content 모두 존재, RLS=true. 4개 콘텐츠 테이블마다 공개 SELECT + 관리자 SELECT/INSERT/UPDATE/DELETE, admin_users 본인 SELECT로 총 21개 정책 확인.
- 관리자 등록: 25200460-6cf9-4a82-8179-36218a6a166a 1건 확인.
- 이관 전 콘텐츠 테이블: 모두 0건.
- 이관 후: 강의 6, FAQ 4, 후기 5, site_content 10개 JSON 묶음.
- 홈페이지 묶음: hero, membership, courses_section, instructor_section, reviews_section, faq_section, cta, footer, instructor_info, categories.
- 강의/FAQ/후기/강사/카테고리: 기존 legacy-data.snapshot.json과 현재 courses.js 일치 확인 후 매핑.
- 기존 스냅샷에 없던 JSX 문구: 현재 소스를 AST로 추출하고 source-components.snapshot.json에 소스 및 SHA-256 보존. 공백/줄바꿈은 텍스트 표현에 맞게 정규화하며 문구 내용은 유지.
- 날짜는 DB date 형식으로 변환. 정상가/할인가/이미지/영상/강의 형태는 기존 값 유지. 원본 ebook는 ebook로 보존했으며 임의로 ebook_vod로 바꾸지 않음.
- HERO는 원본 제목 이미지 경로와 alt 보존. 이미지 파일/화면은 변경하지 않음.
- NULL 링크는 기존에 실제 URL이 없었던 항목. 임의 링크 생성하지 않음.

## 실행/검증 파일

- 002_seed_original_content.sql: 트랜잭션, 쓰기 동시성 잠금, 전송 원문 체크섬, 관리자 등록 확인, 기존 동일 식별자 값 충돌 시 중단, ON CONFLICT DO NOTHING, 커밋 전 필드 대조.
- expected-data.json: DB 필드로 매핑한 기대 데이터.
- validate-seed.mjs: 로컬 메모리 DB에서 두 번 실행해 중복 방지/필드 일치 확인, 기존 행 충돌 시 덮어쓰기 없이 롤백 검증. 실제 DB에 테스트 행은 넣지 않음.
- verify-remote.mjs: Publishable key로 공개 REST 조회만 수행. 모든 DB 관리 필드(id/created_at/updated_at)를 제외한 전체 저장 필드 및 건수 대조. 값/키는 로그에 출력하지 않음.
- verification-result.json: 모든 테이블의 all_fields_match=true, errors=[] 기록.

## 다음 Admin Dashboard 연결 준비

이관 및 원본 일치 검증 후 준비한 계획이며 이번 단계에서 UI/CRUD 코드는 변경하지 않았다.
1. AuthModal/App/Header의 실제 로그인과 admin_users 자신의 행 조회를 연결한다. 사용자 승인 없이 관리자 멤버십 쓰기 권한은 추가하지 않는다.
2. DB snake_case와 기존 카드 camelCase를 명시적으로 변환한다. UUID를 화면 ID로 쓰고 legacy_id는 이관 추적용으로 유지한다.
3. site_content는 위 10개 키의 JSON 구조를 읽는다. 추후 편집 시 제목 강조/줄바꿈/기존 이미지 기반 HERO 디자인을 유지한다.
4. 기존 강의 가격 80% 강제 재계산을 피하고 sale_price를 그대로 표시/저장한다.
5. 일반 방문자 후기 작성은 관리자 전용 INSERT 정책과 별도 접수 경로가 필요하므로 연결 전 운영 방식을 결정한다.
6. 주문/결제/마이페이지 모의 흐름은 이번 콘텐츠 연결과 분리하여 유지한다.
7. CRUD 및 이미지 업로드는 다음 구현 단계에서 진행하며 이번 이관 완료 보고에 포함된 기능 구현이 아니다.
