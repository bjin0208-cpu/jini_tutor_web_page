# JT WITH 플랫폼 확장 아키텍처 검토 보고서

> 작성일: 2026-12-07
> 상태: **분석 및 구조 제안 단계** (코드 변경·앱 통합·유료 서버 계약·결제 연동 미진행)

---

## 1. 확장 목표 및 전제 조건

### 목표
현재 운영 준비 중인 **지니튜터클래스 홈페이지**를 기반으로, 향후 여러 개의 **독립적인 웹앱**과 **설치형 프로그램(데스크톱 앱)**을 하나의 브랜드·계정·권한 체계 안에서 통합 운영하는 **JT WITH 플랫폼**으로 확장한다.

### 반드시 유지해야 할 전제 조건
1. **기존 홈페이지 디자인 및 UX 보존**: 현재 3D 글래스모피즘/보라색 테마와 섹션 구조 유지
2. **기존 Supabase DB(5개 테이블 + 21개 RLS) 및 관리자 인증 유지**: 무중단·비파괴 확장 (`ALTER`/`DROP` 최소화, 신규 테이블 추가 방식)
3. **저비용 점진 확장**: 유료 서버/PG 계약을 서두르지 않고, 무료~저비용 정적 호스팅 + 기존 Supabase 기반으로 1단계부터 검증

---

## 2. 통합 대상 서비스의 성격 비교

| 구분 | 예시 | 배포 방식 | 인증/세션 방식 | 업데이트/배포 과제 |
| :--- | :--- | :--- | :--- | :--- |
| **허브 홈페이지 (현재)** | 지니튜터클래스 / JT WITH 포털 | 정적 웹 (Vite SPA) | Supabase Auth (브라우저 세션) | Git 푸시 자동 배포 |
| **독립 웹앱** | AI 프롬프트 도구, 캔바 보조툴, 정리 체크리스트 앱, 계산기/생성기 등 | 각 앱별 정적 웹 또는 경량 서버 | Supabase Auth SSO (동일 프로젝트) | 앱별 독립 배포·장애 격리 필요 |
| **설치형 프로그램** | Windows/macOS용 자동화 유틸리티, 전자책/템플릿 도구 (Electron, Tauri, Python 등) | `.exe` / `.msi` / `.dmg` 설치파일 | 브라우저 OAuth PKCE + Deep Link(`jtwith://`) 또는 라이선스 키 검증 | 설치파일 호스팅, 자동 업데이트, 기기 수/권한 제한 |

---

## 3. 아키텍처 대안 비교 및 권장안

### 비교표

| 항목 | 대안 A: 단일 모노레포 SPA 통합 | 대안 B: Hub-and-Spoke (권장) | 대안 C: 마이크로프론트엔드 (Module Federation) |
| :--- | :--- | :--- | :--- |
| **구조** | 모든 웹앱 코드를 현재 Vite 앱 안에 라우트로 합침 | 현재 홈페이지를 **JT WITH 허브**로 두고, 각 웹앱·설치형 앱은 **독립 저장소/독립 배포**, **공통 Supabase Auth/DB**만 공유 | 런타임에 원격 JS 번들을 동적 조합 |
| **기존 홈페이지 영향** | 높음 (번들 비대화, 의존성 충돌 위험) | **매우 낮음** (기존 홈페이지 그대로 유지) | 중간 (빌드/런타임 복잡도 상승) |
| **설치형 앱 호환성** | 낮음 (별도 repo 어차피 필요) | **높음** (웹앱과 설치형 앱을 동일한 앱 레지스트리로 일관 관리) | 낮음 |
| **AI(Codex 등) 병렬 개발** | 충돌 잦음 | **최적** (앱마다 독립 작업 가능, 공통 규칙만 공유) | 설정·디버깅 난이도 높음 |
| **유지보수/비용** | 초기만 단순, 앱 3개 이상부터 급격히 복잡 | 무료 정적 호스팅(Vercel/Cloudflare Pages) 조합으로 저비용 | 초기 구축 비용 높음 |

### ✅ 권장 아키텍처: **Hub-and-Spoke (공통 Supabase 허브 + 독립 앱 배포)**

```text
                       ┌───────────────────────────────────────────┐
                       │          JT WITH 공통 백엔드 허브          │
                       │       (기존 Supabase 프로젝트 확장)        │
                       │  - Auth: 단일 계정 (이메일 / 소셜 로그인)   │
                       │  - DB: 기존 5개 테이블 + 플랫폼 테이블     │
                       │  - Storage: 이미지 / 설치파일 메타데이터    │
                       │  - Edge Functions: 라이선스 검증/다운로드  │
                       └──────┬───────────────┬──────────────┬─────┘
                              │               │              │
              ┌───────────────▼──┐    ┌───────▼───────┐   ┌──▼──────────────────┐
              │ JT WITH 메인 허브 │    │ 독립 웹앱들    │   │ 설치형 프로그램들    │
              │ (현재 홈페이지)   │    │ (각자 독립배포)│   │ (Windows / macOS)   │
              │ - 클래스/포털    │    │ - app1.jtwith │   │ - PKCE 로그인 or    │
              │ - 앱 카탈로그    │    │ - app2.jtwith │   │   라이선스 키 검증   │
              │ - 통합 마이페이지 │    │ - ...         │   │ - 자동 업데이트 확인 │
              │ - 통합 어드민    │    │               │   │                     │
              └──────────────────┘    └───────────────┘   └─────────────────────┘
```

**선정 이유**:
1. 현재 지니튜터클래스 홈페이지를 거의 건드리지 않고 **"JT WITH 허브 + 클래스"**로 자연스럽게 확장할 수 있습니다.
2. 각 웹앱(React, Next.js, 순수 HTML 등)과 설치형 프로그램(Tauri, Electron, Python 등)이 **서로 다른 기술 스택**을 써도 자유롭게 붙일 수 있습니다.
3. 특정 웹앱에 오류가 나도 메인 홈페이지나 다른 앱에 영향을 주지 않습니다.

---

## 4. 도메인 및 라우팅 전략

- **메인 허브**: `https://jtwith.com` (또는 기존 도메인 유지 후 추후 연결)
  - 기존 지니튜터클래스 랜딩 유지 + 상단 네비게이션 또는 전용 섹션으로 `JT WITH 앱 / 프로그램` 카탈로그 진입점 추가
- **독립 웹앱 (서브도메인 권장)**:
  - `https://prompt.jtwith.com`, `https://canva-kit.jtwith.com` 등
  - 장점: 각 앱을 Cloudflare Pages / Vercel / Netlify에 독립 연결 가능, 라우팅 충돌 없음
  - 참고: 서브도메인 간 자동 세션 공유가 필요하면 향후 커스텀 도메인 기반 쿠키 저장소(`Domain=.jtwith.com`)로 확장 가능. 초기에는 동일 Supabase 프로젝트 로그인(필요 시 앱별 로그인 유지 또는 SSO 리다이렉트)으로 단순하게 시작 가능.
- **설치형 프로그램 다운로드/안내 페이지**:
  - 메인 허브의 앱 상세 페이지(`앱 소개 → 시스템 요구사항 → 최신 버전 다운로드 → 사용 가이드`)에서 통합 제공

---

## 5. 통합 인증(SSO) 및 권한 계층 확장 설계

현재 인증 구조(`auth.users` + `public.admin_users`)는 **관리자 판정**에 최적화되어 있습니다. 플랫폼 확장 시 기존 `admin_users`를 건드리지 않고 **일반 회원 및 앱별 이용 권한 계층을 옆에 추가**합니다.

### 1) 웹앱 인증 흐름
- 모든 웹앱이 **동일한 Supabase Project URL + Publishable Key** 사용
- 사용자는 JT WITH 계정 1개로 메인 홈페이지와 모든 웹앱 이용
- 각 웹앱은 로그인 후 `user_app_entitlements` 테이블(RLS 적용)을 조회하여 무료/유료/기간제 이용 권한 확인

### 2) 설치형 프로그램 인증 흐름 (2가지 방식 중 앱 성격에 맞게 선택)
- **방식 A: 시스템 브라우저 OAuth PKCE + 커스텀 프로토콜 (`jtwith://auth/callback`)** *(계정 연동형 앱 권장)*
  1. 설치형 앱에서 "JT WITH 로그인" 클릭 → 기본 웹브라우저로 로그인 페이지 오픈
  2. 로그인 완료 시 `jtwith://auth/callback?code=...`로 앱 복귀 → PKCE 토큰 교환
  3. Refresh Token은 OS 보안 저장소(Windows Credential Manager / macOS Keychain)에 저장
- **방식 B: 라이선스 키 + 기기 활성화 (`app_licenses` + `device_activations`)** *(오프라인/단순 배포형 유틸리티 권장)*
  1. 사용자가 JT WITH 마이페이지에서 발급받은 라이선스 키를 설치형 앱에 입력
  2. Supabase Edge Function이 키 유효성·만료일·허용 기기 수(예: 최대 2대) 검증 후 **서명된 오프라인 토큰(JWT/Ed25519)** 반환
  3. 네트워크가 없는 환경에서도 일정 기간(예: 7~14일) 캐시 검증으로 정상 실행 가능

---

## 6. Supabase 데이터베이스 확장 초안 (기존 5개 테이블 무변경)

기존 테이블(`admin_users`, `site_content`, `courses`, `faqs`, `reviews`)은 **단 하나의 컬럼도 깨뜨리지 않고 그대로 유지**합니다. 향후 플랫폼 단계에서 아래 테이블을 **신규 마이그레이션(`003_*.sql` 등)**으로 점진 추가합니다.

| 신규 테이블 (제안) | 역할 | 핵심 컬럼 예시 | RLS 정책 원칙 |
| :--- | :--- | :--- | :--- |
| `public.profiles` | JT WITH 회원 기본 프로필 | `user_id` (PK, `auth.users` FK), `display_name`, `email`, `status` | 본인 조회/수정 + 관리자 전체 조회 |
| `public.apps` | 웹앱 & 설치형 프로그램 통합 카탈로그 | `id`, `slug` (unique), `name`, `app_kind` (`web` \| `desktop`), `access_mode` (`free` \| `login` \| `paid` \| `pass`), `launch_url`, `download_url`, `latest_version`, `platform_os` (`jsonb`), `icon_url`, `visible`, `display_order` | 공개(`visible=true`) 조회 + 관리자 CRUD |
| `public.app_releases` | 설치형 프로그램 버전/다운로드 이력 | `id`, `app_id` (FK), `version`, `os` (`windows` \| `macos`), `installer_url`, `sha256`, `release_notes`, `is_latest` | 공개 조회 + 관리자 CRUD |
| `public.user_entitlements` | 사용자별 강의·웹앱·설치형 앱 이용 권한 | `id`, `user_id`, `target_type` (`course` \| `app` \| `pass`), `target_id`, `status` (`active` \| `expired` \| `revoked`), `starts_at`, `expires_at` | 본인 행 `SELECT`만 허용, 쓰기는 관리자/서버(Edge Function) 전용 |
| `public.app_licenses` *(필요 시)* | 설치형 프로그램 라이선스 키 & 기기 바인딩 | `id`, `user_id`, `app_id`, `license_key_hash`, `max_devices`, `active_devices` (`jsonb`), `status` | 본인 조회 + Edge Function 검증 전용 |

### Storage 버킷 분리 원칙
- `homepage-images` (기존 유지): 홈페이지·강의·후기·앱 아이콘 이미지 전용
- `app-downloads` (추후 선택) 또는 **GitHub Releases / Cloudflare R2**: 설치형 프로그램(`.exe`, `.msi`, `.dmg`)은 파일 용량이 크므로(수십~수백 MB) Supabase 무료 Storage 대역폭을 소모하지 않도록 **GitHub Releases 또는 Cloudflare R2(무료 송신 트래픽)** 사용 권장

---

## 7. 단계별 확장 로드맵 (권장)

| 단계 | 목표 | 범위 | 유료 인프라 필요 여부 |
| :--- | :--- | :--- | :---: |
| **Phase 0 (현재)** | 기준선 확보 | 기능 확인, Git 커밋/백업, Codex 인계 문서화, 확장 구조 검토 | 불필요 |
| **Phase 1 (바로 다음)** | 기존 홈페이지 DB 실연동 | Supabase 프로젝트 재개 → 홈페이지 DB 읽기 연결 → 어드민 CRUD & 이미지 업로드 완성 | 불필요 (Supabase Free) |
| **Phase 2** | JT WITH 앱 카탈로그 추가 | `apps` 테이블 추가 → 홈페이지 내 "JT WITH 앱 & 프로그램" 섹션/드로어 추가 → 어드민에서 앱 등록·링크 관리 | 불필요 |
| **Phase 3** | 공통 회원/권한 계층 & 첫 독립 웹앱 연결 | `profiles`, `user_entitlements` 추가 → 일반 회원 로그인(현재 관리자 전용 `AuthModal` 분리/확장) → 첫 독립 웹앱에 동일 Supabase Auth 연결 | 불필요 (Vercel/Cloudflare Pages Free) |
| **Phase 4** | 설치형 프로그램 연동 & 자동 업데이트 | `app_releases` + GitHub Releases/R2 배포 → PKCE 로그인 또는 라이선스 검증 Edge Function → 필요 시 결제(PG)·Supabase Pro 업그레이드 검토 | 트래픽/유료화 시점에만 검토 |

---

## 8. 주요 리스크 및 사전 고려사항

1. **Supabase Free 플랜 7일 비활성 일시정지(Pause) 리스크**
   - 실제 확인된 이슈: 장기 비활성 시 프로젝트가 자동 일시정지되어 `ENOTFOUND` 발생.
   - 개발 중에는 대시보드에서 재개(Restore)하면 되지만, **외부 사용자에게 실제 앱/홈페이지를 공개 운영하는 시점**에는 Supabase Pro 전환 또는 상시 헬스체크/운영 정책이 반드시 필요함.
2. **관리자 로그인 UI와 일반 회원 로그인 UI 분리 필요**
   - 현재 `AuthModal.jsx`는 "관리자 로그인" 전용으로, 관리자가 아니면 로그인을 차단하는 안내를 띄움.
   - JT WITH 일반 회원이 웹앱/설치형 앱을 쓰려면 향후 **"회원 로그인(전체 공통)"**과 **"관리자 권한 판정(`isAdmin`일 때만 어드민 버튼/패널 표시)"**으로 역할을 자연스럽게 분리해야 함.
3. **설치형 프로그램 코드 서명(Code Signing) 고려**
   - Windows SmartScreen / macOS Gatekeeper 경고는 설치형 프로그램 배포 시 흔한 장벽. 초기 테스트/베타에서는 SHA-256 해시 안내 및 수동 허용 가이드로 시작하고, 유료화 시점에 코드 서명 인증서를 검토하는 것이 비용 효율적임.
4. **방문자 후기 정책**
   - Phase 3에서 일반 회원 로그인이 도입되면 "로그인한 수강생만 후기 작성 가능(`auth.uid() = user_id`)" 정책으로 안전하게 해결 가능.

