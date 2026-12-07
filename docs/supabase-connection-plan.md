# Supabase 연결 준비 및 이관 계획 (2026-09-24)

## 이번 단계의 경계

DB 접속, 테이블 생성, 정책 실행, 관리자 등록, seed 실행은 하지 않는다.
기존 UI/결제/주문/인증 흐름은 아직 변경하지 않는다. 현재 관리자 화면은 보호되지 않은 모의 기능이다.
src/lib/supabaseClient.js는 아직 앱에서 호출하지 않는 준비용 모듈이다.
.env.local의 URL/Publishable key는 사용자가 직접 입력한다. homepage-images는 제공받은 실제 버킷 이름이다.
클라이언트는 persistSession:false로 로그인 세션을 메모리에만 보관한다. 향후 인증 연결 후 새로고침 시 재로그인이 필요하지만 DB 콘텐츠는 유지된다.

## 재진단

- main 브랜치, 기존 수정 5개: App.jsx, index.css, FaqSection.jsx, CtaSection.jsx, Footer.jsx. 모두 색상 변경이며 보존.
- 강의/후기: src/data/courses.js의 coursesData(6), reviewsData(5)를 App.jsx useState로 복사.
- FAQ: 같은 파일 faqsData(4)를 FaqSection.jsx가 직접 참조.
- 주요 문구: Hero, FreeSampleBanner, AlbumGrid, InstructorSection, MarqueeReviews, FaqSection, CtaSection, Footer의 JSX 및 instructorInfo.
- localStorage/sessionStorage 임시 코드 없음. 관리자 이미지/영상은 blob, 후기 사진은 data URL. 업로드 서버 없음.
- AdminDrawer: courses/reviews/orders 탭. AuthModal은 입력 유무만 검사. App/Header에 관리자 권한 검사 없음.
- 주문 탭은 고정 예시, App 구매내역은 메모리, PaymentModal은 setTimeout 모의 성공. 이번 작업에서 보존.

## DB 및 관리자 권한

검토 파일: supabase/drafts/001_schema_and_rls.sql. 자동 migration 폴더가 아니며 실행 도구도 추가하지 않는다.
4개 콘텐츠 테이블 및 public.admin_users를 사용한다. 모든 테이블은 RLS, created_at/updated_at 및 업데이트 트리거를 갖는다.
admin_users.user_id에 실제 Auth UID를 SQL Editor 운영자가 별도 승인 후 등록한다. UID를 프런트엔드 환경변수나 여러 코드에 복제하지 않는다.
일반 로그인 사용자는 자신의 관리자 등록 행만 조회할 수 있고, 클라이언트로 관리자 권한을 추가/수정/삭제할 수 없다.
콘텐츠 공개 SELECT는 visible=true, 관리자는 비공개 행도 조회하고 INSERT/UPDATE/DELETE 가능. 일반 회원의 쓰기는 거절된다.
등록된 관리자가 없으면 누구도 콘텐츠를 쓸 수 없다. 화면 인증과 별개로 DB에서 권한을 강제한다.
기존 객체가 있으면 SQL은 실패/트랜잭션 롤백하도록 작성했다. 기존 테이블/정책을 DROP하거나 덮어쓰지 않는다.
Storage의 기존 정책은 이 SQL에서 수정하지 않는다. 실제 정책은 아직 조회하지 않았으므로 관리자 UID 조건과 버킷 조건을 추후 확인해야 한다.

## 데이터 보존 및 seed 계획

원본 src/data/courses.js 및 현재 JSX는 유지한다. 브라우저 메모리에만 남아 있는 미저장 편집은 소스에서 복구할 수 없으므로 이관 전에 별도로 확인한다.
실행 전: 대상 테이블/기존 데이터 확인 및 백업 -> 원본 대비 seed 검토 -> 사용자 승인 -> 트랜잭션으로 seed -> 건수/값 검증 -> UI 연결 순서.
seed는 기존 항목을 UPDATE/DELETE하지 않고, legacy_id(FAQ는 현재 1부터의 순서) 및 site_content.key 기준 ON CONFLICT DO NOTHING으로 재실행 시 덮어쓰지 않는다.
새 행 id는 DB UUID, 기존 숫자 id는 legacy_id에 보존한다. 배열 순서는 display_order에 저장한다.
원본 데이터 스냅샷은 supabase/drafts/legacy-data.snapshot.json에 보존하며 원본을 변경하지 않는다.

| 현재 필드 | DB 필드 |
| --- | --- |
| price / discountPrice | regular_price / sale_price (80%로 재계산 금지) |
| features / studentsCount / type | key_points / student_count / course_type |
| thumbnail / sampleVideoUrl | thumbnail_url / preview_video_url |
| categoryName / typeName / reviewsCount | category_name / type_name / reviews_count |
| isBest / passAvailable / instructor | is_best / pass_available / instructor |
| FAQ q / a | question / answer |
| 후기 name / course / date / comment / tag | author_name / course_name / review_date / content / highlight_tag |
| 후기 photoUrl / adminReply | photo_url / admin_reply |

기존 평점, 설명, 제목, 가격, 수강생 수, 이미지 주소, 영상 주소를 그대로 이전한다.
review_date는 YYYY.MM.DD를 YYYY-MM-DD로 바꾸고 출력 시 기존 형식으로 표시한다.
기존 author_name에 포함된 직함을 임의로 분리하지 않는다. author_description은 null로 둔다.
기존에 없는 preview_link/enroll_link는 null. 기존 영상의 예시 URL도 임의의 새 URL로 바꾸지 않는다.
초기 건수는 강의 6, FAQ 4, 후기 5이며 초기 항목 visible=true. 기존 공개 목록이므로 이관 시 공개 상태를 보존한다.

## site_content 이관 명세

key + JSON value 방식. 문구/이미지/링크와 내부 버튼 동작을 함께 보존할 수 있다. 모든 값은 기존 소스 또는 승인된 실제 값에서만 가져온다.

- hero: background_image=/images/hero-bg.png, title_image=/images/hero-title-gold.png, title_image_alt는 Hero.jsx 원문 그대로.
- HERO 제목은 이미지에 들어 있다. 텍스트/alt만 DB에서 변경해도 이미지 픽셀은 바뀌지 않는다. 현재 이미지를 유지하고, 향후 이미지 교체 또는 별도 텍스트 렌더링 설계를 승인받아야 한다. hero_small_text/title/description 분해값을 추측하여 만들지 않는다.
- hero_primary_button_text: 클래스 전체 둘러보기. link는 #courses, 내부 action은 scroll_courses.
- hero_secondary_button_text: 무료 맛보기 1강 보기. link=null, action=open_sample. 모달 동작을 가짜 URL로 바꾸지 않는다.
- membership_title: FreeSampleBanner.jsx h3 두 줄과 강조 범위를 JSON 배열로 보존.
- membership_description: 해당 p 원문. membership_price=49000. 두 버튼 문구, 안내 배지, 상품명, 기존 payment/sample action도 보존. 결제 로직 변경은 별도 범위.
- reviews_title/description: MarqueeReviews.jsx h2/p 원문 및 강조 범위 보존.
- faq_title/description: FaqSection.jsx h2/p 원문. 하단 카카오 상담 안내도 별도 key로 보존.
- cta_title: [망설임은 배움을 늦출 뿐입니다, 오늘 바로 지니튜터클래스와 시작하세요]. cta_description 및 배지/버튼 문구/상품명/가격은 CtaSection.jsx 원문 그대로.
- footer_description: Footer.jsx 소개 p 원문.
- footer_email: contact@jinitutorclass.com
- footer_address: 서울특별시 강남구 테헤란로 지니튜터 스튜디오
- footer_business_number: 사업자등록 준비 중 (숫자를 만들지 않음)
- footer_brand/representative/commerce_registration: 지니튜터클래스 (jinitutorclass) / 지니 튜터 / 신고 예정.
- footer 정책 버튼, 환불 요약, 저작권, 디자인 표기는 Footer.jsx 원문을 추가 key로 보존.
- kakao_link/terms_link/privacy_link: 실제 URL이 없으므로 null. 약관/개인정보 버튼의 현재 open_refund action은 유지.
- instructor_info/categories: courses.js 원본 객체/배열 보존. AlbumGrid/InstructorSection의 제목/설명도 추가 key로 추출.
- site_content에는 공개 문구만 저장한다. 개인정보/비밀키/관리자 UID를 넣지 않는다.

## 연결 대상 및 구현 순서 (다음 단계)

1. AuthModal.jsx: Supabase signInWithPassword 및 오류 처리. 일반 가입으로 관리자 권한을 부여하지 않는다.
2. App.jsx/Header.jsx: 서버에서 검증한 사용자와 admin_users 자신의 행으로 관리자 접근 판정. 세션 변경/로그아웃 시 화면 닫기.
3. App.jsx: DB 데이터 로딩 및 기존 카드 props로 변환하는 작은 매핑 계층. 초기 미연결 시 기존 원본 유지; 연결 후 통신 실패나 빈 목록을 초기 데이터로 자동 덮어쓰거나 재seed하지 않는다.
4. AdminDrawer.jsx: 현재 스타일 유지, 홈페이지/강의/후기/FAQ/주문 탭. DB 저장 성공 후 재조회, 실패 시 입력 보존. 가격 80% 강제 계산 제거는 실제 연결 단계에서 처리.
5. AlbumGrid.jsx/SampleModal.jsx: 기존 필드 형태를 매핑해 카드 디자인 유지. visible/display_order 반영. 신청 링크와 기존 결제 동작의 우선순위는 연결 시 결정.
6. FaqSection.jsx: DB 목록/문구 props 사용. 기존 아코디언 및 스타일 유지.
7. MarqueeReviews.jsx: DB 후기 props, 강의 선택 목록도 현재 DB 강의 사용. 원본 coursesData 직접 참조 해소.
8. Hero/FreeSampleBanner/InstructorSection/CtaSection/Footer: site_content props 연결, 기존 DOM과 className 보존. 링크는 허용한 HTTPS/내부 anchor만 사용, 임의 HTML은 렌더링하지 않는다.
9. MyPageModal/PaymentModal 및 주문 예시 로직은 이번 연결 범위에서 수정하지 않는다.

주의: 현재 공개 후기 작성 폼은 관리자 전용 INSERT 정책과 충돌한다. 이번에는 폼을 변경하지 않는다. 영구 저장 연결 전 승인된 별도 후기 접수/검수 경로를 설계하거나 운영 방식을 결정해야 한다. 이를 해결하려고 reviews 테이블에 익명 쓰기를 열지 않는다.
다른 PC는 DB를 재조회해 동일 값 사용. 이미 열려 있는 홈페이지에 즉시 반영하려면 추후 Realtime 또는 재조회 시점 결정.

## 이미지 연결 계획

- 버킷: homepage-images (기존 Public 버킷 사용).
- 기존 URL과 새 File을 별도 상태로 관리. File이 없으면 기존 URL 그대로 유지.
- 새 파일은 타입/크기를 검사하고 UID/UUID 기반 새 경로에 upsert:false 업로드. 기존 파일을 덮어쓰지 않는다.
- blob은 선택 직후 로컬 미리보기에만 사용하고 교체/해제 시 revokeObjectURL. DB 최종 저장은 업로드 성공 후 getPublicUrl 결과.
- 업로드 실패 시 기존 DB 주소/이미지 유지. 업로드 성공 후 DB 저장 실패 시 기존 주소 유지, 새 고아 파일 경로를 기록해 제한된 정리/재시도 처리.
- 기존 파일 삭제는 자동 실행하지 않는다. 다른 항목 참조 여부와 DB 저장 성공을 확인한 별도 정리 단계로 남긴다.
- 현재 Storage 정책의 bucket_id 및 관리자 UID 일치 여부를 먼저 확인. Public 다운로드 가능 여부와 객체 SELECT 정책은 서로 다른 개념이다.
- 후기 사진도 같은 원칙 적용하되 공개 사용자 업로드는 정책/접수 방식 결정 전 허용하지 않는다.
- 현재 로컬 영상 blob은 영구 주소가 아니다. 실제 영상 저장/외부 URL 정책은 별도 결정하며 이미지 버킷에 유료 원본을 넣지 않는다.

## 승인 후 검증 기준

미로그인/일반 사용자: visible=true만 조회, 쓰기/비공개 조회/관리자 등록 불가.
관리자: 비공개 포함 조회, 각 콘텐츠 CRUD, FAQ 순서 변경, 기존 이미지 유지/교체 성공.
Storage: 일반 사용자의 업로드/교체/삭제 거절, 관리자 동작 성공.
기존 데이터 건수/내용/가격/링크/카드 모양 대조, 새로고침/다른 브라우저/배포 환경에서 유지 검증.
SQL은 아직 PostgreSQL에서 실행 검증하지 않았다. 실제 URL/키 입력만으로 DB나 UI 연결이 자동 실행되지 않는다.

## 공식 근거

- https://supabase.com/docs/guides/getting-started/quickstarts/reactjs
- https://supabase.com/docs/guides/getting-started/api-keys
- https://supabase.com/docs/guides/database/postgres/row-level-security
