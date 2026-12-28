# OUR AWARDS · Next.js starter
기존 OUR AWARDS PRD/Figma를 기반으로 만든 개발 환경 초기화 버전입니다. **실서비스 완성본이 아닙니다.**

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
- Next.js 16 App Router, React 19, strict TS, Tailwind 4, ESLint, Vitest, pnpm lockfile
- Supabase SSR browser/server client, Next 16 proxy, Kakao OAuth 로그인 시작, 콜백 및 내부 redirect 검증
- 브랜드 토큰, 공용 레이아웃, 로그인 화면, 네 메뉴 dev-only preview
- .env.example, .gitignore, README, PRD 사본과 기존 SQL 초안
- 인증/멤버 확인 없는 실제 비공개 데이터 표시 금지
- 커플 생성/초대, 시즌, TOP3 CRUD, 업로드, TV 및 RLS 통합 검증은 아직 미구현

## Supabase + Kakao 준비
1. Supabase 프로젝트를 생성하고 URL과 publishable key를 .env.local에 입력합니다.
2. Kakao Developers에서 앱 생성, Kakao Login 활성화, Supabase가 표시하는 OAuth callback URL을 카카오 redirect URI에 등록합니다.
3. Supabase Auth > Kakao에 REST API key와 Kakao Login Client Secret을 등록합니다. 앱 redirect URL allowlist에 http://localhost:3000/auth/callback 및 추후 배포 URL을 등록합니다.
4. APP_ORIGIN에는 앱 자체 origin을 설정합니다. 비밀키는 채팅/브라우저 코드로 전송하지 않습니다.
5. SQL 파일은 supabase/migrations-draft에 보관했습니다. 아직 실행/검증되지 않았고 쓰기 RPC가 없으므로 **실제 DB에 자동 적용하지 않습니다**. 별도 로컬 테스트 DB, migration 검증 및 RPC 구현 후 migrations로 이동합니다.

## 다음 단계
1. Supabase 로컬 CLI/Docker 환경 및 마이그레이션/RLS 테스트
2. 신규 프로필, 커플 생성/초대 수락, 시즌 생성 트랜잭션
3. TOP3 작성/제출, 공개 시간 경계 및 다른 커플 접근 차단 검증
4. 검증된 이미지 업로드, 앨범, 목표, TV 모드

Figma: https://www.figma.com/design/OrlJjxcZGYjGGITrcCMHfS?node-id=5-2
PRD: docs/OUR_AWARDS_PRD.md
