# P1 · 시상식 답변 + 개발 테스트 계정

## 1. 기존 Supabase 프로젝트에 새 마이그레이션 적용
SQL Editor에서 `supabase/migrations/20261228000300_award_writes.sql`만 실행합니다.
이미 적용된 00100/00200은 다시 실행하지 않습니다. RPC는 사용자 JWT, 커플 소속, DB 시각으로 권한을 검사합니다. RLS 정책은 그대로 유지합니다. 이 신규 SQL은 원격 적용 후에만 저장 버튼이 정상적으로 동작합니다.

## 2. MASTER / TEST PARTNER (실제 Auth 테스트 사용자)
운영 사용자와 분리된 이메일 주소 2개를 준비합니다. Dashboard → Authentication → Users → Add user → Create new user에서 email/password와 Auto confirm user를 설정합니다(각각 별도 강력한 비밀번호). 기존 카카오 또는 실사용자 계정은 사용하지 않습니다. Email provider 활성화 여부를 먼저 확인합니다. 마스터도 일반 authenticated 역할이며 service_role 권한을 받지 않습니다.

프로젝트 루트 .env.development.local (Git 제외):
```dotenv
ENABLE_DEV_LOGIN=true
DEV_MASTER_EMAIL=
DEV_MASTER_PASSWORD=
DEV_PARTNER_EMAIL=
DEV_PARTNER_PASSWORD=
```
기존 .env.local의 공개 프로젝트 URL/키는 그대로 유지. 비밀번호와 비밀키는 소스, 채팅, GitHub에 올리지 않습니다.
로컬에서만 실행:
```sh
node --env-file=.env.local --env-file=.env.development.local scripts/seed-dev.mjs --confirm-fixture
pnpm dev --hostname 127.0.0.1
```
스크립트는 실제 사용자 세션으로 전용 프로필, 테스트 커플, 초대 수락, 올해 테스트 시상식을 준비합니다. 기존 비테스트 커플/다른 역할 프로필을 발견하면 중단합니다. 기존 이벤트를 수정하지 않습니다. 테스트 이벤트는 신규 생성 시 현재로부터 7일 뒤 공개되며, 공개 후 수정 불가입니다. 로그인 화면에서 MASTER 또는 TEST PARTNER를 선택합니다. 로그아웃 후 역할을 바꿀 수 있습니다. 서버 액션은 NODE_ENV=development, ENABLE_DEV_LOGIN=true, 포트 3000의 localhost/127.0.0.1에서만 동작합니다. 개발 자격 증명은 Vercel에 등록하지 않습니다.

## 3. 검증
- MASTER: 4개 부문 각각 TOP3 제목/이유 저장, 제출 시 제출 개수 증가. 제출 후 임시저장하면 제출 취소.
- PARTNER: 공개 전 상대 답변은 보이지 않고 완료 개수만 조회. 다른 계정 또한 접근 불가.
- 공개 이후: 최종 제출된 답변만 상대에게 표시, 모든 수정은 RPC가 거부. 미제출 초안은 본인 외 노출하지 않음.
- 공개 경계 테스트는 격리 PGlite SQL 테스트에서 실행. 원격 테스트 계정으로 아직 실제 로그인/저장 검증하지 않음.
- 이미지 첨부는 P2. TV 모드는 P4.
