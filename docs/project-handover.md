# 지니튜터클래스 (→ JT WITH 확장 예정) 프로젝트 인계 문서

> 최종 갱신일: 2026-12-07
> 대상: 향후 개발자 및 OpenAI Codex 등 AI 코딩 에이전트

---

## 1. 프로젝트 개요 및 현재 위치

- **현재 서비스**: 지니튜터클래스 (`jinitutorclass`) 공식 홈페이지 (강의 소개, 강사 인증, 무료 맛보기, 수강후기, FAQ, 어드민 패널, 모의 결제/마이페이지)
- **향후 방향**: 기존 홈페이지의 디자인·기능·Supabase DB·관리자 인증을 그대로 유지하면서, 여러 독립 웹앱과 설치형 프로그램을 통합 운영하는 **JT WITH 플랫폼**으로 점진 확장 예정 ([`docs/jt-with-platform-architecture.md`](./jt-with-platform-architecture.md) 참고)
- **현재 진행 단계**:
  1. 프론트엔드 UI/테마(보라색 3D 글래스모피즘) 완료
  2. Supabase DB 5개 테이블, RLS 21개 정책 생성 및 원본 데이터 이관·검증 완료
  3. Supabase Auth + `admin_users` 기반 실제 관리자 로그인 연결 완료
  4. **다음 단계(미완료)**: 홈페이지 화면 ↔ Supabase DB 읽기 연결, 어드민 패널 실제 DB CRUD 및 Storage 이미지 업로드 연결

---

## 2. 프로젝트 디렉토리 구조

```text
jini_tutor_web_page/
├─ AGENTS.md                           # Codex/에이전트용 진입 규칙 및 문서 안내
├─ index.html                          # Vite 엔트리 HTML (Google Fonts: Inter, Chakra Petch)
├─ package.json                        # 의존성 및 스크립트 (dev/build/preview)
├─ vite.config.js                      # Vite 설정 (port: 3000, host: true)
├─ tailwind.config.js                  # 커스텀 컬러(jinitutorclass), 그림자, 애니메이션
├─ postcss.config.js
├─ .env.local                          # [Git 제외] Supabase URL & Publishable Key
├─ public/images/                      # 정적 이미지 에셋 (hero, instructor, cta, categories 4종)
├─ docs/
│  ├─ project-handover.md              # 본 문서 (종합 인계 가이드)
│  ├─ jt-with-platform-architecture.md # JT WITH 플랫폼 확장 구조 검토 보고서
│  ├─ supabase-connection-plan.md      # Supabase 연결 및 이관 상세 계획
│  └─ supabase-db-preflight-review.md  # DB/RLS/Storage 사전 검토 결과
├─ supabase/
│  ├─ drafts/                          # 최초 설계 초안 및 원본 스냅샷 (실행 금지)
│  ├─ review/
│  │  ├─ 001_create_tables_rls_and_admin.sql  # 1회 실행 완료된 테이블/RLS/관리자 생성 SQL
│  │  └─ validate-local.mjs            # PGlite 로컬 검증 스크립트
│  └─ migration/
│     ├─ 002_seed_original_content.sql # 1회 실행 완료된 원본 콘텐츠 이관 SQL
│     ├─ expected-data.json            # DB 기대 데이터 원본 스냅샷
│     ├─ source-components.snapshot.json # JSX 추출 문구 스냅샷
│     ├─ prepare-seed.mjs / validate-seed.mjs
│     ├─ verify-remote.mjs             # Publishable Key 기반 원격 공개 읽기 대조 스크립트
│     ├─ verification-result.json      # 2026-09-23 검증 통과 기록
│     └─ README.md                     # 이관 결과 및 다음 연결 준비 노트
└─ src/
   ├─ main.jsx                         # React 18 엔트리포인트
   ├─ App.jsx                          # 최상위 상태, 섹션 조합, 모달/어드민 제어
   ├─ index.css                        # Tailwind + 3D 글래스/젤리 유틸리티 & 스크롤바 테마
   ├─ data/
   │  └─ courses.js                    # 기존 정적 데이터 (categories, coursesData, reviewsData, faqsData, instructorInfo)
   ├─ lib/
   │  ├─ supabaseClient.js             # Lazy singleton Supabase 클라이언트 및 URL/Key 형식 검증
   │  └─ adminAccess.js                # 서버 검증(auth.getUser + admin_users 조회)
   ├─ hooks/
   │  └─ useAdminAuth.js               # 인증 상태 구독, 세션 갱신, 로그아웃 훅
   └─ components/
      ├─ Header.jsx                    # 상단 네비게이션, 로그인/로그아웃, 마이페이지, 어드민 버튼
      ├─ Hero.jsx                      # 3D 골드 타이틀 이미지, 마우스 패럴랙스, 4대 카테고리 카드
      ├─ InstructorSection.jsx         # 강사 프로필 및 자격 인증 섹션
      ├─ AlbumGrid.jsx                 # 카테고리 필터 및 강의 카드 그리드
      ├─ FreeSampleBanner.jsx          # 1개월 무제한 이용권 & 무료 맛보기 배너
      ├─ MarqueeReviews.jsx            # 무한 마키 수강후기 + 공개 후기 작성 폼(로컬 메모리)
      ├─ FaqSection.jsx                # FAQ 아코디언
      ├─ CtaSection.jsx                # 하단 전환 CTA 섹션
      ├─ Footer.jsx                    # 사업자 정보, 정책 링크, 환불 요약
      ├─ AuthModal.jsx                 # Supabase 이메일/비밀번호 관리자 로그인 모달
      ├─ AdminDrawer.jsx               # 어드민 드로어 (강의/후기/주문 탭 — 현재 메모리 상태)
      ├─ SampleModal.jsx               # 맛보기 영상 모달
      ├─ PaymentModal.jsx              # 모의(Mock) 결제 모달 (1.5초 setTimeout)
      ├─ MyPageModal.jsx               # 모의(Mock) 마이페이지/수강함 모달
      └─ RefundPolicyModal.jsx         # 환불 정책 안내 모달
```

---

## 3. 기술 스택 및 실행 방법

### 기술 스택
- **Frontend**: React `18.2.0`, Vite `5.1.6` (설치 버전 `5.4.21`), Tailwind CSS `3.4.1`
- **Icons / Utility**: `lucide-react`, `clsx`, `tailwind-merge`
- **Backend / BaaS**: `@supabase/supabase-js` `2.117.1` (PostgreSQL + RLS + Supabase Auth + Storage)

### 로컬 실행 및 빌드 명령
> **Windows PowerShell 주의**: 시스템 실행 정책으로 `npm.ps1`이 차단된 환경이므로 PowerShell에서는 `npm` 대신 **`npm.cmd`**를 사용합니다.

```powershell
# 개발 서버 실행 (http://localhost:3000)
npm.cmd run dev

# 프로덕션 빌드 검증
npm.cmd run build

# 빌드 미리보기
npm.cmd run preview

# 원격 Supabase 공개 읽기 데이터 일치 검증 (읽기 전용)
node supabase/migration/verify-remote.mjs
```

---

## 4. 환경 설정 (`.env.local`)

프로젝트 루트의 `.env.local` 파일에 아래 두 변수를 설정합니다. `.gitignore`의 `*.local` 규칙으로 Git에서 자동 제외되며, **실제 키 값은 절대 코드나 문서에 커밋하지 않습니다.**

```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_<...>
```

### 클라이언트 검증 규칙 (`src/lib/supabaseClient.js`)
- `VITE_SUPABASE_URL`: 인증 정보(username/password)가 없는 `https:` URL만 허용
- `VITE_SUPABASE_PUBLISHABLE_KEY`: 반드시 `sb_publishable_` 접두사만 허용 (`service_role` / Secret 키 프론트엔드 사용 원천 차단)
- Auth 옵션: `{ persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }`
- Storage 버킷 상수: `HOMEPAGE_IMAGES_BUCKET = 'homepage-images'`

---

## 5. Supabase 데이터베이스 및 Storage 구조

실제 프로젝트명: `JiniTutorWeb` (생성 SQL: `supabase/review/001_create_tables_rls_and_admin.sql`, 이관 SQL: `supabase/migration/002_seed_original_content.sql`)

### 테이블 요약 (총 5개, 모두 `RLS = ON` + `homepage_updated_at` 트리거 적용)

| 테이블 | 기본키 | 주요 컬럼 | 초기 이관 건수 |
| :--- | :--- | :--- | :---: |
| `public.admin_users` | `user_id` (`auth.users.id` FK) | `created_at`, `updated_at` | 1건 |
| `public.site_content` | `key` (`text`) | `value` (`jsonb`), `visible` | 10건 |
| `public.courses` | `id` (`uuid`) | `legacy_id`, `title`, `category`, `category_name`, `regular_price`, `sale_price`, `description`, `key_points` (`jsonb`), `student_count`, `rating`, `course_type`, `type_name`, `instructor`, `reviews_count`, `is_best`, `pass_available`, `thumbnail_url`, `preview_video_url`, `preview_link`, `enroll_link`, `visible`, `display_order` | 6건 |
| `public.faqs` | `id` (`uuid`) | `legacy_id`, `question`, `answer`, `visible`, `display_order` | 4건 |
| `public.reviews` | `id` (`uuid`) | `legacy_id`, `author_name`, `course_name`, `review_date` (`date`), `rating` (`1~5`), `content`, `author_description`, `highlight_tag`, `photo_url`, `admin_reply`, `visible`, `display_order` | 5건 |

- **`site_content` 10개 키**: `hero`, `membership`, `courses_section`, `instructor_section`, `reviews_section`, `faq_section`, `cta`, `footer`, `instructor_info`, `categories`
- **데이터 무결성 제약**:
  - `courses.thumbnail_url`, `courses.preview_video_url`, `reviews.photo_url`은 `blob:` / `data:` URL 저장을 `CHECK` 제약으로 차단
  - `courses.course_type` 허용값: `'online' | 'vod' | 'ebook' | 'ebook_vod' | 'offline'`
  - `homepage_set_updated_at()` 트리거가 `created_at` 변조를 막고 `updated_at`을 서버 시각으로 자동 갱신

### RLS 정책 요약 (총 21개)
- **`admin_users` (1개)**: `authenticated` 사용자가 본인 행(`user_id = auth.uid()`)만 `SELECT` 가능. 클라이언트 `INSERT/UPDATE/DELETE` 권한 및 정책 없음 (관리자 등록은 SQL Editor에서 `postgres` 역할로만 수행).
- **콘텐츠 4개 테이블 (각 5개 × 4 = 20개)**:
  - `public_read_visible`: `anon`, `authenticated` 모두 `visible = true` 행 `SELECT` 허용
  - `admin_read_all`, `admin_insert`, `admin_update`, `admin_delete`: `admin_users`에 `auth.uid()`가 존재하는 `authenticated` 사용자만 전체 조회 및 쓰기 허용

### Storage 버킷
- 버킷명: `homepage-images` (Public 버킷)
- 현재 DB 생성 SQL은 `storage` 스키마를 수정하지 않음. 실제 업로드 기능 연결 전에 Supabase Dashboard에서 `storage.objects` 정책(관리자 UID 일치 및 넓은 허용 정책 유무)을 최종 확인해야 함 (`docs/supabase-db-preflight-review.md` 참고).

### ⚠️ 현재 운영 상태 주의 (2026-12-07 확인)
- `2026-12-07` 원격 연결 확인 시 `.env.local`의 Supabase 호스트가 **`ENOTFOUND`**를 반환함 (일반 인터넷 `supabase.com`, `github.com`은 `HTTP 200` 정상).
- 마지막 원격 검증(`2026-09-23`) 이후 장기 비활성으로 **Supabase Free 플랜 프로젝트가 자동 일시정지(Paused)** 되었을 가능성이 높음.
- **조치 방법**: Supabase Dashboard에서 프로젝트 상태를 확인하고 **Restore(재개)** 후 `node supabase/migration/verify-remote.mjs`를 재실행하여 `all_fields_match: true`를 확인해야 함.

---

## 6. 인증 및 권한 검증 방식

1. **로그인 (`src/components/AuthModal.jsx`)**:
   - `getSupabaseClient().auth.signInWithPassword({ email, password })` 실행
   - 로그인 성공 직후 `refreshAccess()` 호출 → `isAdmin`이 `false`이면 어드민 접근 차단 및 안내 메시지 표시
2. **서버 검증 (`src/lib/adminAccess.js`)**:
   - 로컬 캐시/메타데이터를 신뢰하지 않고 매번 `client.auth.getUser()`로 서버 세션 검증
   - `public.admin_users`에서 `user_id = data.user.id` 행을 `maybeSingle()`로 조회해 `isAdmin` 판정
3. **상태 구독 (`src/hooks/useAdminAuth.js`)**:
   - `onAuthStateChange` 구독 시 auth lock 내부에서 직접 `await`하지 않고 `setTimeout(..., 0)`으로 안전하게 `refreshAccess()` 호출
   - `revision` 카운터로 비동기 경쟁 상태(race condition) 방지
   - `signOut({ scope: 'local' })` 호출 시 즉시 상태 초기화
4. **UI 제어 (`src/App.jsx`, `src/components/Header.jsx`)**:
   - `!auth.loading && !auth.isAdmin`이면 `isAdminOpen` 자동 닫힘
   - 헤더의 `어드민` 버튼 클릭 시 `auth.refreshAccess()` 재검증 후 관리자면 드로어 오픈, 아니면 `AuthModal` 오픈
   - 헤더의 `로그인 / 수강신청` 버튼은 로그인 상태에 따라 `로그아웃`으로 전환

---

## 7. 완료된 기능 vs 미완료 작업

### ✅ 완료된 기능
- 반응형 메인 레이아웃 및 보라색 3D 글래스모피즘 테마 통일 (`App.jsx`, `index.css`, `FaqSection.jsx`, `CtaSection.jsx`, `Footer.jsx`)
- Hero 섹션 3D 골드 타이틀, 마우스 패럴랙스, 4개 카테고리 카드 및 호버 애니메이션
- 강의 앨범 카테고리 필터링, 맛보기 영상 모달(`SampleModal`), 환불 정책 모달(`RefundPolicyModal`)
- 무한 마키 수강후기 표시 및 로컬 상태 후기 작성 UI (`MarqueeReviews`)
- 어드민 드로어 UI (`AdminDrawer`: 강의 추가/수정/삭제, 사진/영상 로컬 미리보기, 후기 답글/삭제/신고 UI, 주문 예시 탭)
- Supabase DB 스키마·RLS 구축 및 원본 콘텐츠 100% 이관·검증
- Supabase 실제 관리자 인증 (`supabaseClient.js`, `adminAccess.js`, `useAdminAuth.js`, `AuthModal.jsx`)

### ⏳ 미완료 작업 (우선순위 순)
1. **[선행 확인] Supabase 프로젝트 복구 및 로그인 실동작 확인**
   - Dashboard에서 프로젝트 Restore → `node supabase/migration/verify-remote.mjs` 통과 확인 → 로컬 `http://localhost:3000`에서 실제 관리자 계정 로그인/로그아웃 확인
2. **홈페이지 ↔ Supabase DB 읽기 연결**
   - `App.jsx`에서 `courses`, `faqs`, `reviews`, `site_content`를 조회하고 DB `snake_case` ↔ 컴포넌트 `camelCase` 매핑 계층 추가
   - 각 섹션 컴포넌트(`AlbumGrid`, `FaqSection`, `MarqueeReviews`, `Hero`, `FreeSampleBanner`, `InstructorSection`, `CtaSection`, `Footer`)가 DB 데이터를 props로 받도록 연결 (통신 실패/빈 목록을 로컬 초기값으로 덮어쓰거나 재seed하지 않음)
3. **어드민 패널(`AdminDrawer.jsx`) 실제 DB CRUD + Storage 업로드 연결**
   - 홈페이지 문구(`site_content`), 강의(`courses`), 후기(`reviews`), FAQ(`faqs`) 실제 DB 저장/수정/삭제
   - `AdminDrawer.jsx`의 할인가 `price * 0.8` 강제 계산 제거 → `regular_price` / `sale_price` 별도 입력·보존
   - 이미지 업로드는 `homepage-images` 버킷에 `upsert: false` 업로드 후 `getPublicUrl` 결과를 DB에 저장 (`blob:` URL은 미리보기 전용 + `revokeObjectURL` 정리)
   - 동영상(`preview_video_url`)은 `blob:` 저장 불가하므로 외부 URL(YouTube/Vimeo 등) 또는 별도 영상 스토리지 정책 결정 필요
4. **방문자 공개 후기 작성 처리 방식 결정**
   - 현재 `reviews` 테이블은 관리자 전용 `INSERT` 정책이므로 `MarqueeReviews.jsx`의 공개 후기 작성 폼과 충돌
   - 익명 쓰기를 열지 않고, 별도 검수 테이블/Edge Function/외부 폼 또는 로그인 회원 전용 정책 중 택일 필요
5. **결제(`PaymentModal`) 및 마이페이지(`MyPageModal`) 실연동** *(추후 별도 단계)*
   - 현재 1.5초 `setTimeout` 모의 결제 및 메모리 상태 구매내역. 실제 PG 계약 및 주문 테이블 설계 전까지 현 상태 유지.
6. **JT WITH 플랫폼 확장 설계 승인 후 단계적 구현**
   - 상세 검토 내용은 [`docs/jt-with-platform-architecture.md`](./jt-with-platform-architecture.md) 참고.

---

## 8. 향후 개발자 / Codex 작업 원칙

- **보존 우선**: 사용자 승인 없이 기존 홈페이지의 디자인(보라색 글래스모피즘, HERO 이미지 타이틀), 기존 5개 테이블 구조, RLS 정책, 모의 결제/마이페이지 흐름을 임의로 파괴하거나 덮어쓰지 않습니다.
- **보안 경계**: 프론트엔드에 `service_role`/Secret 키를 절대 두지 않습니다. 관리자 판정은 항상 `admin_users` 테이블과 DB RLS로 강제합니다.
- **SQL 안전성**: `supabase/review/001_*`와 `supabase/migration/002_*`는 최초 1회 실행 완료된 파일입니다. 향후 DB 변경은 반드시 새 번호의 마이그레이션 파일(`003_*.sql` 등)로 작성하고 사용자 승인 후 실행합니다.
- **빌드 검증**: 코드 수정 후에는 `npm.cmd run build`로 빌드 오류 여부를 확인합니다.

