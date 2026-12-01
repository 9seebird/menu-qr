# 메뉴판 작업실

`/studio`에서 이메일 인증 코드로 로그인해 메뉴판을 만든다. 처음 공개할 때 주소 이름을 정하면 `menu.trendkit.app/dongne`과 같은 고정 주소가 생긴다. 손님은 로그인 없이 공개 메뉴를 읽고, 수정은 메뉴판을 발급한 계정에서만 할 수 있다.

- 주소는 영문 소문자와 숫자, 단어 사이의 하이픈으로 3~40자까지 쓸 수 있다. 중복은 PostgreSQL 기본 키로 막는다. 공개 후에는 가격·품절·디자인을 업데이트해도 주소를 유지한다.
- 온라인 QR은 매장 공용 주소로 발급한다. 이전 HTML 편집기의 테이블 입력과 공개 경로의 선택적 `?table=02` 표시는 유지한다.
- `dist/index.html`을 파일로 직접 열면 기존 로컬 편집기와 HTML 내보내기를 사용할 수 있다. 사진 포함 공개 메뉴는 최대 100개 항목, 전체 약 2MB다.

## 로컬에서 확인

Node.js 24와 pnpm 10을 사용한다. 기존 편집기만 시험할 때는 `dist/index.html`을 연다.

온라인 편집을 로컬로 확인하려면 Docker와 Supabase CLI를 사용한다. 아래 명령은 이 프로젝트의 로컬 Supabase와 작업실을 시작한다.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm dlx supabase@3.4.0 start
cp .env.example .env.local
```

`supabase status`에 나오는 로컬 Project URL과 Publishable 키를 `.env.local`에 각각 `SUPABASE_URL`과 `SUPABASE_PUBLISHABLE_KEY`로 넣고 `pnpm dev`를 실행한다. 작업실은 [127.0.0.1:8794/studio](http://127.0.0.1:8794/studio)에서 열고, 로컬 인증 코드는 [Mailpit](http://127.0.0.1:55324/)에서 확인한다. 로컬 Supabase는 공유 운영 환경으로 쓰지 않는다.

## Vercel에 올리기

1. 이 서비스용 Supabase 프로젝트를 만든다. SQL 마이그레이션을 적용한 뒤 Email 로그인과 신규 가입을 켠다. Custom SMTP를 먼저 연결하고, 가입 확인과 매직 링크 이메일의 본문을 [로그인 코드 템플릿](supabase/templates/login-code.html)으로 바꾼다. 운영 프로젝트의 템플릿은 Supabase 대시보드의 Authentication → Emails에서 저장한다.
2. Vercel에서 `menu-qr` 프로젝트를 만들거나 연결하고 Supabase 프로젝트 URL과 Publishable 키를 Production 환경 변수에 넣는다. Secret 또는 Service Role 키는 사용하지 않는다.
3. Vercel에 `menu.trendkit.app`을 추가하고 Vercel이 해당 프로젝트에 표시하는 DNS 레코드를 적용한다. 웹사이트 주소는 한 번 설정하고, 매장별 경로는 작업실이 발급한다.

```sh
pnpm dlx supabase@3.4.0 login
pnpm dlx supabase@3.4.0 link --project-ref YOUR_PROJECT_REF
pnpm dlx supabase@3.4.0 db push --remote

pnpm dlx vercel link
pnpm dlx vercel env add SUPABASE_URL production
pnpm dlx vercel env add SUPABASE_PUBLISHABLE_KEY production
pnpm dlx vercel --prod
pnpm dlx vercel domains add menu.trendkit.app menu-qr
pnpm dlx vercel domains inspect menu.trendkit.app
```

[Vercel 도메인 안내](https://vercel.com/docs/domains/set-up-custom-domain) · [Supabase 이메일 인증](https://supabase.com/docs/guides/auth/auth-email-passwordless) · [Custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp)
