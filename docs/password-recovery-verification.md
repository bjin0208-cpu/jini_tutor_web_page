# 비밀번호 복구 구현 및 검증

- 2026-12-07: 기존 관리자와 일반 사용자 모두 사용할 수 있는 복구 화면을 추가했다.
- 변경: src/App.jsx의 복구 진입 분기, src/components/PasswordRecovery.jsx의 토큰 세션 확인·비밀번호 확인·변경·로컬 로그아웃.
- 복구 링크의 URL fragment에서 recovery 유형과 토큰을 확인하고 화면 표시 전에 주소에서 제거한다. Supabase setSession과 getUser로 서버 검증한다. URL에 남긴 토큰이나 비밀번호를 로그에 기록하지 않는다.
- 일반 홈페이지 로그인은 기존 detectSessionInUrl:false 및 getUser/admin_users 권한 판정을 유지한다. 복구 화면에서는 일반 홈페이지를 마운트하지 않는다.
- 현재 지원: Supabase 기본 implicit recovery redirect (type=recovery와 access_token/refresh_token fragment). PKCE code 또는 커스텀 token_hash 템플릿은 구현하지 않았다. 링크 만료/오류 및 토큰 없는 /reset-password는 오류 안내.
- 검증: npm.cmd run build 성공. readAdminAccess 단위 확인: 미로그인/비관리자 거부, 관리자 허용, 조회 실패 거부. 기존 관리자 인증 코드는 미변경.
- 미검증: 실제 recovery 메일, 실제 비밀번호 변경, 브라우저 새로고침 및 실제 관리자 로그인/세션 종료, 비관리자 실계정. 자격 증명이나 복구 링크는 수집하지 않았다.
- 복구 중 새로고침 시 복구 화면을 다시 열려면 새 메일이 필요할 수 있다. 실제 운영 전 전체 흐름 검증이 필요하다.
- Dashboard > Authentication > URL Configuration: 로컬 테스트 시 Site URL을 http://127.0.0.1:3000/ 로 설정하거나 실제 발송 방법의 redirect URL을 같은 주소로 지정하고 Redirect URLs에 해당 URL을 등록. 운영값은 원래 주소를 기록한 후 테스트를 마치면 복원한다. 발송 메일은 기본 Supabase recovery 템플릿(ConfirmationURL)을 사용한다.
- 정식 배포나 DB/RLS/계정 변경은 이 작업에 포함하지 않는다.

## 최근 관리자 로그인 상태

- 사용자가 Supabase 인증 로그에서 비밀번호 복구 후 신규 로그인 실패(HTTP 400, Invalid login credentials)를 확인했다. 실패의 정확한 원인은 확인되지 않았다.
- 이후 사용자가 직접 관리자 페이지에 정상 로그인했다고 확인했다. 추가 로그인 진단과 인증 코드 수정은 중단했다.
