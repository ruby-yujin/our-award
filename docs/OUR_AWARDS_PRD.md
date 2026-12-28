# OUR AWARDS — 커플 연말결산 웹앱 PRD v1.0
작성 기준: 2026-12-28 | 상태: MVP 기획/화면 디자인 확정 초안
대상: 개발자, 디자이너, 제품 담당자
Figma: https://www.figma.com/design/OrlJjxcZGYjGGITrcCMHfS?node-id=5-2
기존 FigJam: https://www.figma.com/board/sUEAWAPilYahyET9NMpajQ
DB 설계: OUR_AWARDS_schema.sql (Supabase 프로젝트에 적용 전 검증 및 RPC 구현 필요)

> **P2 변경 (2026-12-28):** 추억 앨범 대신 명예의 전당(상장 제작)을 구현한다. 기존 앨범 관련 기획/기존 Figma 프레임은 보존된 역사적 초안이며, P2의 실제 동작과 DB는 [P2 변경 명세](P2_CERTIFICATES.md)가 우선한다.

## 1. 제품 개요
**한 해를 함께 돌아보고, 서로에게 박수를 보내는 시간.**
OUR AWARDS는 연인/부부가 서로에게 인상 깊었던 한 해의 추억을 비공개로 기록하고, 지정한 시상식 시각에 함께 공개하는 모바일 퍼스트 웹 서비스다.
- 첫 시즌 2026, 이후 연도별 기록 재사용. 브랜드는 OUR AWARDS, 시즌 타이틀은 YYYY OUR AWARDS.
- 가입 가능한 여러 커플을 지원하되 모든 추억은 각 커플에 한정된 비공개 공간에 저장한다.
- MVP: 무료, 결제/공개 피드/광고/친구 검색/AI 평가 없이 핵심 경험에 집중.
- 경쟁이나 점수 평가 대신 두 사람이 각각 선정한 순간을 소개한다. TOP1~3 순서는 사용자가 입력한다.
- 예시 커플: 창훈 & 유진. 실제 사용자의 사진과 답변은 디자인에 포함하지 않음.

## 2. 목표 및 성공 지표
| 목표 | MVP 검증 지표 (목표 가설) |
|---|---|
| 가입 후 커플 연결 | 가입 커플의 연결 완료율 60% 이상 |
| 시상식 준비 | 연결된 커플 중 두 사람 모두 각 1개 이상 부문 제출 비율 50% 이상 |
| 시상식 참여 | 공개 시각 이후 한 번 이상 공개 화면 또는 TV 모드 방문 비율 50% 이상 |
| 반복 사용 | 다음 시즌 신규 이벤트 생성율 추적 (장기 지표) |
| 안정성 | 다른 커플/공개 전 상대방 답변 및 사진 접근 성공 0건; 핵심 오류 복구 가능 |
수치는 초기 가설이며 실제 서비스 데이터를 통해 조정. 이벤트 분석에 개인 답변, 사진, 초대 토큰, 원문 제목 등을 수집하지 않는다.

## 3. 사용자/역할
| 역할 | 설명 및 권한 |
|---|---|
| 방문자 | 로그인/이용약관/개인정보처리방침만 접근 |
| 인증 사용자 | 닉네임 설정, 커플 공간 개설 또는 초대 가입 |
| 커플 개설자 | 초대 발급, 최초 시즌 생성. 상대방 비공개 답변에 대한 특권 없음 |
| 연결된 파트너 | 본인 답변 작성/제출, 공동 앨범/목표 접근, 공개 후 양쪽 제출 열람 |
| 운영자 | 일반 서비스 기능에 커플 원문 접근 UI 없음. 보안/삭제 요청은 제한된 별도 운영 절차 |
한 계정당 활성 커플 한 개, 커플당 최대 두 사람. 초대 코드 8자리(표시 하이픈 불포함), 24시간 유효, 1회 사용. 링크에는 별도의 고엔트로피 토큰 사용. 토큰 원문 미저장, 서버 레이트 리밋, 재발급 시 기존 초대 폐기. 자기 자신/이미 연결된 계정/만료 코드/동시 수락을 거절한다.

## 4. 비공개 공개 규칙 (P0)
- 연결 후 시즌 생성: 연도, 행사명, 공개 날짜/시각, IANA 시간대(기본 Asia/Seoul) 입력. 기본 2026-12-31 22:00 KST = 2026-12-31 13:00 UTC. 실제 서비스는 각 커플이 설정.
- 공개 시각은 서버의 timestamptz 및 DB now() 기준. 클라이언트 시간/D-Day는 표현만 담당한다.
- MVP는 행사 생성 전에 날짜 최종 확인 후 고정한다. 생성/수정 API에서 과거 시각 또는 일방의 조기 공개/시간 변경 금지. 향후 양측 합의 변경 기능 검토.
- OPEN: 공개 전. 각 작성자는 자기 초안/제출 내용과 사진만 열람·수정. 상대방에게는 제출 부문 수 등 요약만 반환한다.
- REVEALED: now() >= reveal_at. 제출 상태인 부문만 커플 양측에게 공개한다. 미제출 초안은 영구 비공개로 남으며 화면에서는 ‘미제출’ 표시. 작성/수정/삭제 잠금(계정 삭제 및 개인정보 처리 요청은 별도 절차).
- 제출은 부문당 3개 완성 시만 가능. 공개 전 재수정 시 자동으로 초안 전환, 재제출 필요. 순위는 1,2,3 고유. 사진은 선택, 제목·이유 필수.
- 두 명이 먼저 작성했더라도 미리 공개되지 않는다. 한 사람이 미제출해도 예약 시각에 제출한 기록만 공개된다.
- 사진 URL/메타데이터, HTML/RSC/JSON 응답, 캐시, 검색, TV 모드, Realtime, 오류 로그도 동일 규칙을 적용한다.
- 앨범과 공동 목표는 즉시 공유. 개인 목표는 공개 시각 이후 파트너에게 공유; 공개 전엔 본인만.
- 공개 시각 직후에는 최신 서버 데이터를 다시 조회하고 기존 숨김 UI만 단순 토글하지 않는다.
- 다른 커플의 ID 추측, URL 조작, 비공개 버킷 객체 경로 조작 모두 서버/RLS에서 차단.

## 5. IA 및 라우팅
| 경로 | 페이지 | 접근 |
|---|---|---|
| / | 로그인 랜딩 또는 홈 리다이렉트 | 공개 |
| /login | 카카오 로그인 | 공개 |
| /auth/callback | OAuth code 교환 후 안전한 내부 redirect | 인증 흐름 |
| /onboarding | 닉네임/커플 생성·초대 참여 | 인증, 미연결 |
| /invite/[token] | 초대 검증, 로그인 복귀, 가입 확인 | 인증 필요 |
| /couple/waiting | 초대 링크, 코드 재발급, 참여 상태 | 커플 개설자 |
| /events/new | 연도, 제목, 공개 시각 및 확인 | 연결 2명 |
| /home | 시즌 전환, D-Day, 양쪽 제출 현황, TV 버튼 | 멤버 |
| /awards | 4개 부문과 진행상태, 공개 상태 | 멤버 |
| /awards/[category] | 본인 TOP3 목록/공개 후 양쪽 결과 | 멤버 |
| /awards/[category]/[rank]/edit | 순위별 제목·이유·사진 | 본인, 공개 전 |
| /hall-of-fame | 부문별 수상작, 특별상, 상장 제작/다운로드 | 멤버 |
| /album | 명예의 전당으로 이동 (기존 링크 호환) | 멤버 |
| /goals | 공동/개인 목표 | 멤버 |
| /goals/new | 유형, 제목, 확인 날짜 선택 | 멤버 |
| /settings | 커플 정보, 공개 시각, 로그아웃, 데이터 요청 | 멤버 |
| /tv/[eventId] | 16:9 오프닝/발표 모드 | 같은 커플 멤버 |
| /terms, /privacy | 실제 공개 전 법률·개인정보 검토 필요 | 공개 |
모바일 하단 내비게이션은 홈/시상식/명예의 전당/새해 목표 4개. 로그인·온보딩·작성·TV에서는 숨김. 설정은 헤더 진입. 모든 보호 경로는 서버 인증/멤버십 검증.

## 6. 화면별 명세 및 Figma 연결
Figma의 새 페이지 “05 · Web App MVP — Mobile + TV”, 기존 브랜드 유지. 390×844 모바일 14프레임, 1920×1080 TV 2프레임. 아래 예시 날짜와 이름은 편집할 수 있다.
| ID | 화면 | 내용/동작 및 상태 | Figma node |
|---|---|---|---|
| S01 | 로그인 | 브랜드, 카카오 CTA, 약관 링크, 실패·취소 후 재시도 | 6:3 |
| S02 | 커플 연결 | 신규 공간 생성 또는 초대 코드 참여, 잘못된 코드 오류 | 6:18 |
| S03 | 초대 대기 | 1회 초대, 공유/재발급, 연결 완료 시 홈/시즌 생성 이동 | 6:45 |
| S04 | 홈 | 시즌명, D-Day, 나/상대 제출 완료 부문 수(원문 없음), TV 진입 | 6:76 |
| S05 | 시상식 | 4개 부문, 작성 0~3, 제출 여부, 공개 시각 | 6:127 |
| S06 | 추억 앨범 | 2열 사진 그리드, 추가, 날짜순, 빈/로딩 상태 | 6:184 |
| S07 | 새해 목표 | 공동/개인 구분, 완료 체크, 추가, 상대 개인 잠금 | 6:237 |
| S08 | TOP3 목록 | 순위 1~3, 완료/임시 저장 상태, 3개 작성 후 제출 | 6:283 |
| S09 | 기록 작성 | 제목, 이유, 선택 사진, 미리보기, 임시 저장, unsaved 확인 | 6:335 |
| S10 | 앨범 등록 | 이미지, 제목, 날짜, 업로드 진행, 실패 시 복구 | 6:364 |
| S11 | 제출 완료 | 공개 예정/잠금 상태, 재수정 안내 | 6:392 |
| S12 | 공개 결과 | 각 부문 양쪽 TOP3, 작성자, 사진, 미제출 안내 | 6:433 |
| S13 | 설정 | 커플, 시각, 계정/로그아웃, 삭제/데이터 요청 | 6:478 |
| S14 | 업로드 실패 | 입력 보존, 실패 이유, 재시도, 취소 | 6:506 |
| T01 | TV 대기 | 기존 15초 3D 물결 영상 loop, 공개 시각까지 대기 | 6:531 |
| T02 | TV 발표 | 공개 부문, TOP 순위, 작성자, 제목, 이유, 실제 사진, 이전/다음 | 6:544 |
| S15 | 시즌 생성 | 행사명, 연도, 날짜/시간/시간대, 고정 확인 모달, 생성 | PRD 명세 (Figma 미제작) |
| S16 | 목표 추가 | 공동/개인 유형, 제목, 확인 날짜(선택), 개인 공개 정책 | PRD 명세 (Figma 미제작) |
| S17 | 앨범 상세 | 사진 확대, 제목, 날짜, 본인 항목만 삭제/수정 | PRD 명세 (Figma 미제작) |
| S18 | 연결 해제/탈퇴 | 결과 설명, 재인증, 신청/확인, 서버 삭제 상태 | PRD 명세 (Figma 미제작) |
추가 화면은 Figma Starter 호출 한도 때문에 이 문서에 설계로만 기록했다. 프로토타입 인터랙션 연결 및 실제 앱 구현은 아직 수행하지 않음.

## 7. 상세 기능 요구사항
### FR01 로그인 · P0
- Supabase Auth Kakao OAuth, PKCE + cookie 기반 SSR. 카카오 동의 항목 최소화, 닉네임 앱에서 직접 설정 가능. 토큰/시크릿 서버 쪽에 한정.
- app redirect: 허용된 동일 origin 또는 정해진 relative path만 허용. 로그인 취소/실패 상태 표시. 모바일 사파리/Android Chrome/카카오 인앱 브라우저 검증.
- 신규 사용자는 온보딩, 연결 계정은 홈, 시즌 없음은 시즌 생성으로 이동.
### FR02 커플 연결 · P0
- 생성 및 수락은 DB 트랜잭션/RPC. max 2 slots, unique user_id, 초대 소진 lock, 초대 해시 및 만료, rate limit; 재발급 기존 코드 폐기.
- 커플 관계 변경/삭제는 사용자 재확인과 접근 차단, 보존·공동 기록 처리 정책에 따라 서버에서 수행한다. 계정/커플 탈퇴 실제 정책 확정 필요(출시 전).
### FR03 시즌 · P0
- 연도별 이벤트 unique(couple_id, season_year). 공개 시간은 확정 후 고정. 기본 연말(12/31)과 사용자가 지정한 시각을 표시(다른 연말 날짜도 지원, 시즌 단위).
- 파일/DB 요청에는 eventId를 사용하고 membership 확인. 이전 시즌 읽기 유지.
### FR04 시상식 · P0
| category_key | 부문 | 질문 |
|---|---|---|
| funny | 올해의 웃긴 순간 | 생각만 해도 웃음 나는 순간은? |
| admiration | 올해의 반한 순간 | 상대가 가장 멋있거나 예뻤던 순간은? |
| gratitude | 올해의 고마운 순간 | 가장 고마웠던 배려는? |
| happiness | 올해의 행복한 순간 | 함께라서 가장 행복했던 순간은? |
- 사람별 4부문×3개=최대 12개, 커플별 최대 24개 발표 항목.
- 제목 1~80자, 이유 1~300자, 순위 1~3, 사진 최대 1개(선택). 공백만 입력 거절.
- 임시 저장/제출 분리. 부문별 제출은 트랜잭션으로 정확히 3개와 미완료 업로드 없는지 검증. 중복 요청 idempotent.
- 공개 전 수정은 본인만, 제출한 내용 수정 시 draft로 전환. 공개 후 제출물 읽기 전용.
### FR05 사진 업로드 · P0
- award 사진과 album 사진은 완전히 다른 경로 및 접근 조건. 공개 전 상장 사진이 앨범/검색/TV에 섞이지 않음.
- 원본 최대 10MB, JPEG/PNG/WebP, 앱에서 EXIF 위치정보 제거 및 2048px 이내/안전한 WebP 변환. 서버는 실제 magic bytes, 해상도/디코드 제한, 콘텐츠 타입 검증, EXIF 제거 재확인.
- MVP는 검증 서버/함수에서 이미지 업로드. Vercel request body 상한을 고려해 클라이언트 리사이즈 후 요청 3MB 이하, 넘으면 Supabase Edge Function/스테이징 업로드 설계 후 확장. 원본이 허용 범위라도 변환 후 상한 초과 시 재압축 또는 안내.
- private bucket, 서버 전용 업로드/삭제, 인증 사용자의 파일 SELECT에 RLS. 공개 직전/직후 권한 재검증. 가능하면 서버 인증 다운로드/짧은 signed URL(예: 60초), 공유 가능한 서명 URL임을 인지하고 로그 금지.
- row reservation → image validation → upload → DB finalize. 실패 시 객체/row 정리, 재시도, orphan 정리 작업. 사진 교체는 서버 원자성/재시도 보상 설계(객체 저장소와 DB는 단일 트랜잭션 아님).
- 파일 수 상한: 앨범 시즌당 100장 초기 제안; 비율 유지, 썸네일 최적화, 무한 스크롤/페이지 20장.
### FR06 앨범 · P0
- 업로드 화면에 ‘커플 즉시 공유’ 명시. 연결된 멤버만 조회.
- 제목 1~80자, 날짜 선택, 소유자만 수정/삭제. 사진 삭제는 서버에서 접근 방지 후 객체 삭제.
### FR07 새해 목표 · P0
- 목표 유형: 공동(즉시 공유, 두 사람 수정/완료 가능), 개인(본인 수정, 공개 전 본인만/공개 후 상대 읽기).
- 제목 1~100자, 확인 날짜 선택, 완료 체크, 최대 30개/유형/시즌 초기 제안. 생성 연도는 event.season_year +1.
- 개인 목표는 공개 이후에도 본인만 수정할 수 있고, 공동 목표는 계속 함께 수정 가능. 목표 변경이 시상식 답변 비공개 정책에 영향을 주지 않는다.
### FR08 TV 발표 모드 · P0
- 로그인된 브라우저/노트북 TV 연결 또는 미러링; 공개 URL/핀/익명 캐스트 토큰 MVP 제외.
- /tv/[eventId] 공개 전 영상 loop, muted, playsInline, 사용자 전체 화면 버튼, 안내. 기존 Opening 영상은 공용 브랜드 에셋이므로 승인된 원본을 앱 정적 경로에 저장 가능. 개인 데이터는 포함하지 않음.
- 공개 시각 이후 서버에서 공개 데이터를 조회해 오프닝 → 부문 4개 → 각 부문 TOP3 두 사람 → 2027 목표 → 엔딩. 미제출 항목 건너뛰거나 안내. 표시 장수 동적.
- ArrowLeft/Right, Space, Escape 및 터치/클릭. TV safe area 5%, 자막 길면 폰트 축소/페이지 분리. 발표용 view에서 작성/설정 버튼 숨김.
- 모니터 16:9 외 화면은 letterbox, full-screen API 미지원 시 브라우저 전체 화면 안내. TV에 직접 로그인하지 않는 미러링 권장.
- 화면 전환에는 사운드 없음(사용자 별도 재생). 영상 재생 실패 시 기존 정적 Opening 표시.
### FR09 계정 및 개인정보 · 출시 전 필수
- 이용약관·개인정보처리방침·카카오 동의 항목·정보 삭제 및 보존 정책 실제 적용 검토.
- 앱은 사용자가 직접 자신의 데이터 내보내기/삭제를 요청할 수 있도록 한다. 관계 해제와 공동 기록 처리, 서명 링크 회수, Storage 객체 삭제/백업 보존 기간 정책을 출시 전에 명확히 구현/안내.

## 8. 디자인 시스템 및 반응형
- 기존 골드 하트/별 엠블럼 재사용. Black #151412, Gold #C9A35D, Champagne #E6C782, Ivory #F5E6C9. panel #211F1B, border #4B4030, muted #B6AA96, status green #A6C6A1, Kakao CTA #FEE500(실제 배포는 카카오 공식 버튼 가이드 확인).
- 영문: Cormorant Garamond, 한글: Noto Sans KR. 제목 26px, 카드 16~18px, 본문 14~16px, 보조 12~13px; 실제 브라우저 최소 16px input(모바일 확대 방지), 접근성 AA 대비 목표.
- mobile 360~479 (기준 390), tablet 768+, desktop 1024+. 좁은 화면 줄바꿈, desktop max-width 960px 및 2~3열. TV 1920×1080.
- 콘텐츠 좌우 20px, 간격 8/12/16/24, 카드 radius 14px, CTA 높이 50px, interactive target 최소 44px. 하단 nav safe-area + scroll padding.
- 키보드, focus visible, aria labels, status text (색상만 의존 금지), aria-live 업로드/제출, reduced-motion 지원.
- UI 컴포넌트: AppShell, Header, BottomNav, Button, Card, StatusChip, Countdown, SubmissionProgress, AwardCategoryCard, RankEditor, PhotoPicker, PhotoGrid, GoalCard, ConfirmDialog, EmptyState, ErrorState, Skeleton, TVSlide.
- Figma 시안은 샘플 사진 위치 표시, 실제 콘텐츠/프로토타입 연결 전 단계. 추가 화면과 컴포넌트 variant library는 후속 제작.

## 9. 기술 아키텍처
Next.js 16 (App Router, TypeScript strict), Tailwind CSS 4, pnpm, Supabase Auth/Postgres/Storage, Vercel. TanStack Query는 client mutation/업로드상태/캐시 무효화에 한정해 사용하고, 서버 데이터 기본은 RSC/Route handlers. Zustand는 TV slide index/재생 옵션 등 ephemeral UI 상태에만 사용. 원문이나 토큰을 localStorage에 저장하지 않음. React Hook Form + Zod 제안.
- @supabase/ssr + @supabase/supabase-js, browser/server client 분리, proxy.ts로 필요한 세션 갱신. 서버 권한 확인 + RLS 동시 적용. 로그인 OAuth callback code exchange, 세션 쿠키 설정.
- browser에 publishable key만 노출; Supabase secret/service_role, Kakao client_secret은 서버 비밀 환경변수. secret key 우회 접근은 필요한 검증된 서버 이미지 처리/관리 업무에만 제한.
- 민감 경로 동적 렌더링/no-store; 사용자별 민감 응답 CDN/shared cache 금지. Query keys에 event/user 포함하고 로그아웃/커플 변경 시 캐시 제거.
- 권한 없는 객체 접근은 403/404 일관 처리, 다른 커플 존재 여부를 누설하지 않음.
- 공개 시각은 DB server now() 기반. countdown은 서버 시각 보정, 공개 시각·focus refresh. Realtime은 제출 부문 수만 노출하는 전용 안전 요약이 준비되기 전 사용하지 않음.

### 제안 소스 구조
```
src/
  app/
    (public)/login/page.tsx
    auth/callback/route.ts
    (protected)/onboarding/page.tsx
    (protected)/home/page.tsx
    (protected)/awards/[category]/page.tsx
    (protected)/awards/[category]/[rank]/edit/page.tsx
    (protected)/album/{page.tsx,new/page.tsx,[id]/page.tsx}
    (protected)/goals/{page.tsx,new/page.tsx}
    (protected)/settings/page.tsx
    (protected)/events/new/page.tsx
    tv/[eventId]/page.tsx
    api/{couples,invites,events,awards,media,album,goals}/...
  components/{ui,layout,awards,album,goals,tv}/
  features/{auth,couple,event,awards,media,goals}/
  lib/{supabase,validation,permissions,time}/
  types/database.types.ts
  proxy.ts
supabase/migrations/
supabase/tests/
public/brand/ (opening-loop.mp4, emblem)
```
### 환경설정 (실제 값은 미포함)
NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, APP_ORIGIN; private server secret only where essential. 카카오 REST API key와 client secret은 Supabase Kakao provider 설정에 등록. 카카오 측 redirect URI는 Supabase /auth/v1/callback; Supabase redirect allow list에는 앱 /auth/callback 추가. 로컬/preview/production 각 URI를 명시적으로 허용. 공식 문서 기준 실제 콘솔 설정 검증 필요.

## 10. 데이터베이스 / ERD
별첨 SQL은 DDL 및 읽기 RLS/권한 기반의 초안이다. 실제 배포에 필요한 쓰기 RPC, Storage 검증 업로드, 운영 삭제, 테스트는 아직 미구현이다. SQL을 배포 완료/보안 감사 완료로 간주하지 말 것.
```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : owns
  COUPLES ||--o{ COUPLE_MEMBERS : has
  PROFILES ||--o| COUPLE_MEMBERS : joins
  COUPLES ||--o{ COUPLE_INVITES : issues
  COUPLES ||--o{ EVENTS : hosts
  EVENTS ||--o{ AWARD_SUBMISSIONS : has
  AWARD_CATEGORIES ||--o{ AWARD_SUBMISSIONS : categorizes
  COUPLE_MEMBERS ||--o{ AWARD_SUBMISSIONS : writes
  AWARD_SUBMISSIONS ||--o{ AWARD_ENTRIES : contains
  EVENTS ||--o{ ALBUM_ITEMS : has
  COUPLE_MEMBERS ||--o{ ALBUM_ITEMS : uploads
  EVENTS ||--o{ GOALS : has
  COUPLE_MEMBERS ||--o{ GOALS : creates
```
| 테이블 | 핵심 컬럼/제약 | 읽기 규칙 |
|---|---|---|
| profiles | user_id PK, nickname, created_at | 본인 및 같은 커플 |
| couples | id PK, name, created_by | 멤버 |
| couple_members | (couple_id,user_id) PK, slot 1/2 unique, user unique | 해당 커플 |
| couple_invites | token_digest, code_digest, expiry, consumed_at | 직접 조회 금지 |
| events | couple_id, season_year UNIQUE, reveal_at timestamptz, timezone | 멤버 |
| award_categories | key PK, label, sort_order | 인증 사용자 |
| award_submissions | id, event_id, couple_id, author_id, category_key, state, submitted_at; unique(event, author, category) | 본인 또는 공개 후 submitted |
| award_entries | submission_id, rank 1..3 unique, title, reason, image_ready | 제출 읽기와 동일 |
| album_items | event_id,couple_id,author_id,title,memory_date,image_ready | 본인 또는 완성된 사진인 경우 파트너 |
| goals | event_id,couple_id,author_id,kind,title, target_date, completed_at | 공동은 멤버, 개인은 본인/공개 이후 |
Storage bucket: private our-awards-media. award/{submission_id}/{entry_id}.webp, album/{couple_id}/{item_id}.webp. 경로 추측은 권한 없음. 파일 SELECT 정책도 DB 행과 시각을 재검증하도록 설계. 업로드/삭제는 검증된 서버 전용. 초대/관리 테이블 직접 API 접근 불가.

## 11. API/RPC 계약 (개발 예정)
| Method | 경로/RPC | 요청 | 조건/응답 |
|---|---|---|---|
| POST | /api/couples | name | 인증/미연결; 원자적 couple+member slot1 |
| POST | /api/invites | coupleId | 개설자/slot 빈 상태; 24h code+link, 기존 revoke |
| POST | /api/invites/accept | token 또는 code | 로그인/attempt limit/transaction lock; slot2 |
| POST | /api/events | name, seasonYear, revealAt, timezone | 두 명 연결; future; 409 duplicate; 고정 |
| GET | /api/events/[id]/summary | eventId | serverNow, revealAt, ownDone, partnerDone 숫자만 |
| GET | /api/awards | eventId | category, 내 진행상태, 공개 여부(상대 원문 없음) |
| PUT | /api/awards/[category]/[rank] | eventId,title,reason | 본인/공개 전; draft 전환, 반환 row ID |
| POST | /api/awards/[category]/submit | eventId | 3개, 검증 사진, 공개 전; atomic submit |
| GET | /api/events/[id]/reveal | eventId | 공개 시각 이후 제출 내용과 허용된 이미지, 403/409 전 |
| POST | /api/media | target(kind, entry/item id), image | actor 검사, sanitize, upload, finalize |
| GET | /api/media/[kind]/[id] | id | RLS와 같은 권한, 짧은 signed URL 혹은 인증 stream |
| POST/GET | /api/album | eventId,title,date, image | 멤버, 썸네일 페이지, 본인 수정/삭제 |
| POST/PATCH | /api/goals | eventId,kind,title,targetDate,completed | membership + owner/shared rule |
| GET | /api/tv/[id] | eventId | 공개 전 시각만; 공개 후 제출물 읽기 |
서버 오류 코드는 AUTH_REQUIRED, NOT_MEMBER, INVITE_INVALID, INVITE_EXPIRED, INVITE_USED, COUPLE_FULL, EVENT_LOCKED, NOT_REVEALED, INVALID_INPUT, IMAGE_TOO_LARGE, UPLOAD_FAILED, CONFLICT, RATE_LIMITED. 응답에 상대 원문/다른 커플 존재 유출 금지. Client 표시 메시지는 친절하게.

## 12. 보안 및 테스트 수용 기준
| 테스트 | 통과 조건 |
|---|---|
| A/B/C 계정, A-B 커플, C 다른 커플 | C는 모든 A/B event, entry, image, album, goal, 요약 접근 불가 |
| 공개 1초 전 | A가 B의 제출본/초안/첨부 이미지를 직접 Data API, Storage, TV endpoint로 요청해도 없음/거절 |
| 공개 정각/이후 | 제출된 B의 항목만 A에게 열림; B 초안은 여전히 차단. 서버 time 기반 |
| 제출 검증 | 1~2개/중복 rank/공백/잘못된 이미지 경로 거절. 3개 정상 완료 후 submit |
| race | 초대 동시 사용 최대 1명, slot 3 생성 금지, 동일 계정 여러 커플 가입 불가 |
| 공개 시간 변경 | 멤버/개설자/API 직접 수정 모두 차단. 조기 공개 불가 |
| 캐시 | 로그인 변경 시 이전 커플 원문/사진 없음. signed URL TTL 및 no-store |
| 파일 | 10MB 초과/잘못된 mime/파일 signature/EXIF/이미지 폭탄 검증, 실패 보상 및 재시도 |
| OAuth | redirect allowlist, 취소·실패·새로고침, 모바일 브라우저, 로그아웃 |
| TV | 16:9, 영상 loop, 공개 전 원문 없음, 공개 후 0~24개의 제출 항목 처리 |
| 접근성 | 320~430 폭 스크롤, 키보드/focus, 스크린리더, reduced motion, 색상 대비 |
| 개인정보 | 삭제 요청, 계정/공간 접근 종료, 공동 기록 처리 및 백업 안내 |
Vitest/Zod unit, SQL pgTAP/RLS integration (local Supabase), Playwright E2E with A/B/C seeded users, 실기기 Safari/Chrome 및 TV 테스트. CI: lint, typecheck, test, migration reset, E2E. 운영 배포 전 security review.

## 13. 개발 우선순위 / 작업 순서
| 단계 | 범위 | 완료 정의 |
|---|---|---|
| 1 | Next.js 16 스캐폴드 + 브랜드 토큰 + 레이아웃 | 4개 메뉴 모바일 UI, route guard |
| 2 | Supabase 로컬, Auth+Kakao, couple/invite/event RPC | A/B 연결, C 격리, 시각 불변 테스트 |
| 3 | 4×TOP3 draft/submit, 공개 읽기 + private media | 공개 경계 RLS 및 저장/실패 복구 통과 |
| 4 | album + goals | 공동·개인 공개 규칙 통과 |
| 5 | TV 발표 + 오프닝 루프 | 실제 공개 데이터 presentation |
| 6 | QA/접근성/개인정보/배포 | E2E, Vercel env, 실제 카카오 로그인, 삭제 정책 |
기한: 12/31 지인용 베타를 목표로 한다면 1~3단계/TV 기본 모드 우선, 앨범·목표는 최소 UI; 타인 커플 공개 서비스는 보안·정책·운영 테스트 이후. 완료 일정은 개발 리소스 검증 후 확정.

## 14. 공식 참고 자료 (2026-12-28 확인)
- Supabase Kakao Auth: https://supabase.com/docs/guides/auth/social-sign-in/auth-kakao
- Supabase SSR Next.js: https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs
- Supabase RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase Storage access control: https://supabase.com/docs/guides/storage/security/access-control
- Supabase private file download: https://supabase.com/docs/guides/storage/serving/downloads
- Kakao app settings: https://developers.kakao.com/docs/en/app-setting/app

## 15. 확인할 제품 결정
1) 시즌 생성 후 공개 시간 변경 불가를 MVP 기본값으로 제안; 양쪽 합의 기능은 차기 버전.
2) 앨범/공동 목표만 즉시 공유, 개인 목표는 당일 이후 공개.
3) 앱 내 로그인된 TV 화면 또는 미러링만 지원. 별도 TV pairing/public link 제외.
4) 가입/커플 관계 종료/공동 기록 삭제 정책과 분석 동의는 정식 출시 전 사용자와 결정.
5) Figma UI는 실제 생성된 16개 정적 프레임이다. 클릭 프로토타입, 실행 웹사이트, 카카오/DB 구축 및 배포는 미완료.
