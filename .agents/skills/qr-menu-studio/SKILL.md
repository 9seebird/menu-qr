---
name: qr-menu-studio
description: TrendKit 메뉴판 작업실에서 매장별 공개 주소와 QR 발급, 소유자 편집 권한, 메뉴 디자인, 독립 HTML 내보내기를 수정·검증할 때 사용한다. 실제 주문과 PG 연동은 별도 작업이다.
---

# 메뉴판 작업실

- 원격 저장소는 `9seebird/menu-qr`다. `/studio`는 로그인 편집기, `/{slug}`는 공개 화면이다. Vercel은 `vercel.json`에서 경로를 연결한다. 매장마다 Vercel 도메인을 추가하는 작업은 없다.
- `supabase/migrations/202611300001_menu_sites.sql`은 주소 형식과 유일성, 소유자 RLS, 공개 읽기 RPC를 정의한다. 가입은 Supabase 이메일 OTP다. 브라우저/API 설정에는 Publishable 키만 쓴다. 주소와 소유자 컬럼은 가입자가 직접 수정할 수 없고, 업데이트는 기존 revision과 일치할 때만 반영한다.
- `/studio`에는 이메일 입력, OTP 입력·재요청, 로그인 후 상단 고정 로그아웃 상태가 있다. 화면 자동 검증에는 테스트용 Auth 요청을 사용하고 실제 메일 수신은 승인된 이메일로 확인한다. 운영 Supabase의 Confirm sign up과 Magic Link 모두 `supabase/templates/login-code.html`을 대시보드에 적용한다. 새 무료 프로젝트는 Custom SMTP 연결 뒤 템플릿을 편집할 수 있다.
- OTP 요청과 재요청은 로그인 카드 상단의 `#auth-status`에 진행 상태를 표시한다. Auth 요청이 성공하면 전송 완료를 표시하며, 실패하면 오류를 표시한다. 브라우저 검증에서 OTP 응답을 지연시켜 진행 문구와 요청 버튼 잠금을 확인한 뒤 성공과 오류 각각의 상태를 확인한다.
- 지금은 매장 공용 QR을 기본으로 발급한다. 기존 파일 편집기의 테이블 입력과 공개 경로의 선택적 `table` 값을 지원한다. 공개 QR을 유지하려면 도메인과 매장 경로를 유지한다.
- `lib/guest-layout.mjs`가 공개 화면과 HTML 내보내기의 공통 렌더러다. `pnpm build`는 이 코드를 `dist/index.html`에 인라인으로 넣고 온라인 편집기 스크립트를 묶는다. 온라인 편집은 공개/업데이트 버튼으로 저장하고, 파일 편집기는 브라우저의 `localStorage`와 HTML 다운로드를 쓴다.
- 내 매장과 포인트 색상은 `dist/index.html`의 `.studio-select` 스타일을 공유한다. 지원 브라우저에서는 `::picker(select)`로 목록을 꾸미고, 그 외 브라우저는 공통 스타일의 입력부와 시스템 선택 목록을 쓴다. 실제 `select`의 값과 change 이벤트를 유지한다. 포인트 색상을 추가하거나 바꿀 때 선택기의 색상 칩과 `lib/guest-layout.mjs`의 색상을 함께 확인한다. 긴 매장명, 좁은 화면, 클릭과 키보드 선택을 검증한다.
- 상단 내보내기는 HTML과 QR 대화상자를 연다. 파일 편집기는 디자인 저장 후 HTML로 내보낸다. 온라인 편집은 공개 시 디자인을 함께 적용한다. QR 인코더는 인라인 MIT qrcode-generator 1.4.4다.
- `README.md`의 로컬 Supabase 흐름과 배포 환경 변수 설정을 사용한다. 두 계정으로 중복 주소 등록과 비소유자의 조회·수정 차단을 확인한다. 공개 URL은 로그아웃 상태로 확인하고, QR PNG 해독 결과와 메뉴 변경 후의 주소가 같은지 검사한다. 사용자가 직접 배포하며 명시적으로 요청한 경우에만 대신한다.
