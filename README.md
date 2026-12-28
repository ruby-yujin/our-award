# OUR AWARDS · v0.2.1 Supabase foundation
기존 OUR AWARDS PRD/Figma 기반 개발 환경과 Supabase 기반 마이그레이션입니다. **실서비스 완성본이 아닙니다.**

## 시작
```bash
# Node 22.13 이상 권장, pnpm 11.25.0 사용
# pnpm이 없다면: npm install -g pnpm@11.25.0
pnpm install --frozen-lockfile
cp .env.example .env.local
pnpm dev
```
http://localhost:3000 에 접속. Supabase 설정 없이 UI 미리보기는 개발 모드의 /preview/home 에서만 열립니다. 모든 샘플 데이터는 가상입니다.
```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

## 현재 범위
- P2 명예의 전당: [설계/DB 적용 안내](docs/P2_CERTIFICATES.md). P1 제출 부문별 1개 + 특별상 1개, 상장 PNG 다운로드 및 공개 정책.
- Next.js 16 App Router, React 19, strict TS, Tailwind 4, ESLint, Vitest, pnpm lockfile
- Supabase SSR browser/server client, Next 16 proxy, Kakao OAuth 로그인 시작, 콜백 및 내부 redirect 검증
- 브랜드 토큰, 공용 레이아웃, 로그인 화면, 네 메뉴 dev-only preview
- .env.example, .gitignore, README, PRD 사본과 기존 SQL 초안
- 인증/멤버 확인 없는 실제 비공개 데이터 표시 금지
- 커플 생성/초대·시즌 생성 DB RPC 및 PostgreSQL 정책 테스트 구현. 화면 연결, 실제 Supabase 서비스 테스트, TOP3 CRUD, 업로드, TV는 미구현

## Supabase + Kakao 준비
1. Supabase 프로젝트를 생성하고 URL과 publishable key를 .env.local에 입력합니다.
2. Kakao Developers에서 앱 생성, Kakao Login 활성화, Supabase가 표시하는 OAuth callback URL을 카카오 redirect URI에 등록합니다.
3. Supabase Auth > Kakao에 REST API key와 Kakao Login Client Secret을 등록합니다. 앱 redirect URL allowlist에 http://localhost:3000/auth/callback 및 추후 배포 URL을 등록합니다.
4. APP_ORIGIN에는 앱 자체 origin을 설정합니다. 비밀키는 채팅/브라우저 코드로 전송하지 않습니다.
5. 원래 SQL 초안은 supabase/migrations-draft에 보관했습니다. 실행 대상은 supabase/migrations의 두 파일입니다. 로컬 전체 스택 테스트 후 새 원격 프로젝트에 적용하세요. [구축 안내](docs/SUPABASE_SETUP.md)

## 다음 단계
1. Supabase 실제 로컬/클라우드 및 Kakao OAuth 확인
2. 신규 프로필, 커플 생성/초대 수락, 시즌 생성 UI와 RPC 연동
3. TOP3 작성/제출, 공개 시간 경계 및 다른 커플 접근 차단 검증
4. 검증된 이미지 업로드, 명예의 전당, 목표, TV 모드

Figma: https://www.figma.com/design/OrlJjxcZGYjGGITrcCMHfS?node-id=5-2
PRD: docs/OUR_AWARDS_PRD.md

## 원격 배포 상태
2026-12-28 실제 our-awards Free 프로젝트에 두 migration 적용 완료. 동일 migration을 다시 실행하지 마세요. [배포 내역 및 후속 작업](docs/REMOTE_DEPLOYMENT.md).
