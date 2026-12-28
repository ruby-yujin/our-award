import { z } from "zod";

export const nicknameSchema = z.string().trim().min(1).max(40);
export const coupleNameSchema = z.string().trim().min(1).max(60);
export const inviteSchema = z.string().trim().transform(v => v.replaceAll("-", "").toUpperCase()).pipe(z.string().regex(/^[0-9A-F]{8}$/));
export const eventSchema = z.object({
  year: z.coerce.number().int().min(2026).max(2200),
  name: z.string().trim().min(1).max(80),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
});
export function seoulRevealAt(date: string, time: string): string | null {
  const parsed = new Date(`${date}T${time}:00+09:00`);
  if (!Number.isFinite(parsed.getTime())) return null;
  // Guard against JS normalizing impossible dates.
  const local = new Date(parsed.getTime() + 9 * 3600_000).toISOString().slice(0, 16);
  return local === `${date}T${time}` ? parsed.toISOString() : null;
}
export type FormState = { error?: string; invite?: { code: string; expiresAt: string } };
export function actionError(message?: string): FormState {
  const messages: Record<string, string> = {
    AUTH_REQUIRED: "다시 로그인해 주세요.",
    INVALID_INPUT: "입력한 내용을 확인해 주세요.",
    PROFILE_REQUIRED: "닉네임을 먼저 등록해 주세요.",
    ALREADY_JOINED: "이미 커플 공간에 참여하고 있습니다. 홈으로 이동해 주세요.",
    NOT_MEMBER: "이 작업을 수행할 권한이 없습니다.",
    COUPLE_FULL: "이미 두 사람이 연결되어 있습니다. 페이지를 새로고침해 주세요.",
    COUPLE_NOT_READY: "두 사람이 모두 연결된 후 시상식을 만들 수 있습니다.",
    RATE_LIMITED: "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
    INVITE_INVALID: "초대코드가 잘못되었거나 만료되었습니다.",
    "23505": "이미 등록된 항목입니다. 페이지를 새로고침해 주세요.",
  };
  return { error: messages[message ?? ""] ?? "요청을 완료하지 못했습니다. 잠시 후 다시 시도해 주세요." };
}
