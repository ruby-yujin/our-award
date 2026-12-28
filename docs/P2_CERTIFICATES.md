# P2 — 명예의 전당
2026-12-28 변경안. P2 추억 앨범 계획을 대체한다. 기존 Figma 블랙·골드 브랜드 토큰을 재사용하되 UI 코드만 변경(기존 Figma 파일 자체는 변경하지 않음).

## 사용자 흐름
- 홈 / 시상식 / 명예의 전당 / 새해 목표. 기존 /album은 /hall-of-fame으로 이동.
- 각 사람은 자신의 P1 최종 제출 TOP3에서 부문별 하나를 골라 상대에게 상장을 수여한다. 두 사람이 각 4개 정규상 + 1개 자유 제목 특별상(최대 커플당 10개).
- 후보를 선택하면 P1 제목, 사진(있을 경우), 이유가 자동 반영된다. 이유는 상장 문구로 편집할 수 있다(300자). 특별상은 제목 80자와 문구를 직접 입력한다.
- 수상자/수여자 닉네임은 DB에서 결정하고 저장 시점 스냅샷을 남긴다. 수여일은 시상식 날짜(KST).
- 저장된 상장만 PNG로 다운로드(1200×1600, 브라우저 Canvas). 이미지 복사를 위해 새 Storage 객체를 만들지 않으며 P1의 인증 이미지 API를 재사용한다.
- P1 제출을 수정하면 원본 버전이 변경되므로 상장을 재확인/저장해야 한다. 오래된 상장은 본인에게만 표시되고 다운로드 및 상대 공개 대상에서도 제외된다.
- 상장은 공개 시각 전까지 상대에게 비공개, 공개 이후 내 받은 상장에서 열람. P1 답변은 공개 후 수정 금지 그대로 유지한다. 상장만 공개 후에도 만들거나 고칠 수 있다(늦은 상장 작성 허용).
- 실제 TV 진행 기능은 P4로 남겨 두며 P4에서 award_certificates를 조회한다.

## DB
새 migration: supabase/migrations/20261228000500_certificates.sql
- award_certificates: event_id, couple_id, author_id, recipient_id, category_key, entry_id, source_updated_at, award_title, source_title, message, giver_name, recipient_name, updated_at. 기존 album_items 및 모든 P1 데이터 보존.
- UNIQUE(event_id, author_id, category_key), FK event/couple/author/recipient/entry, special만 entry 없는 상장 허용.
- save_award_certificate RPC: 인증 세션의 auth.uid(), 커플 멤버십, 상대방 존재, 이벤트/카테고리/본인 제출자로 한정된 후보와 동일한 버전 확인. P1과 동일한 이벤트 행 잠금. 일반 사용자 직접 write 권한 없음.
- SELECT RLS: 같은 커플의 본인 상장 또는 공개 시간 이후 받은 현재 버전의 상장만 허용. 익명/다른 커플 차단.
- 마이그레이션 00100~00400이 적용된 실제 프로젝트에 00500만 신규 실행. SQL Editor에 URL 대신 Raw SQL 내용 전체 복사. 비밀키 추가 불필요. 운영 배포는 migration 적용 확인 후 master 병합.
- PGlite 테스트는 Supabase의 auth, storage 스키마 모의 환경이다. 원격 로그인 및 실제 데이터로 두 계정 교차 테스트는 별도 필요.

## 확인 순서
1. 개발 서버에서 /preview/hall-of-fame 예시 디자인 및 PNG 확인.
2. master 테스트 계정으로 P1 네 부문 제출 → 명예의 전당에서 후보 선택, 문구 수정, 저장, PNG 다운로드.
3. 파트너 계정에서 공개 전 상대 상장 없음 확인. 내 상장만 만들기.
4. 별도 테스트 시즌의 공개 시각 이후 받은 상장 및 사진 확인. 운영 행사 시각을 강제로 변경하지 않는다.
5. pnpm check, pnpm build.
