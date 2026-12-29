"use client";

import { useActionState, useState } from "react";
import { ArrowRight, Copy, Heart, KeyRound, RefreshCw } from "lucide-react";
import { saveProfile, createCouple, joinCouple, issueInvite, createEvent } from "./actions";
import type { FormState } from "./validation";

const field = "mt-2 min-h-12 w-full rounded-xl border border-border bg-midnight px-4 py-3 text-base text-ivory placeholder:text-muted/70";
const primary = "flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-champagne px-4 py-3 font-semibold text-midnight disabled:opacity-50";
const secondary = "flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-gold px-4 py-3 font-medium text-champagne disabled:opacity-50";
const initial: FormState = {};

function ErrorText({state}: {state: FormState}) {
  return state.error ? <p role="alert" className="text-sm text-danger">{state.error}</p> : null;
}
export function ProfileForm() {
  const [state, action, pending] = useActionState(saveProfile, initial);
  return <form action={action} className="space-y-5">
    <label className="block text-sm font-medium">닉네임<input className={field} name="nickname" required maxLength={40} placeholder="예: 자몽" autoComplete="nickname"/></label>
    <ErrorText state={state}/><button className={primary} disabled={pending}>{pending ? "저장 중…" : <>다음 <ArrowRight size={18}/></>}</button>
  </form>;
}

export function CoupleForms() {
  const [mode, setMode] = useState<"create"|"join">("create");
  const [createState, createAction, creating] = useActionState(createCouple, initial);
  const [joinState, joinAction, joining] = useActionState(joinCouple, initial);
  return <div className="space-y-5">
    <div aria-label="커플 연결 방식" className="grid grid-cols-2 gap-2">
      <button type="button" aria-pressed={mode === "create"} disabled={creating || joining} onClick={() => setMode("create")} className={mode === "create" ? primary : secondary}><Heart size={18}/> 새 공간 만들기</button>
      <button type="button" aria-pressed={mode === "join"} disabled={creating || joining} onClick={() => setMode("join")} className={mode === "join" ? primary : secondary}><KeyRound size={18}/> 초대받았어요</button>
    </div>
    {mode === "create" ? <form action={createAction} className="space-y-4">
      <label className="block text-sm">우리의 커플 이름<input name="name" required maxLength={60} className={field} placeholder="예: 자몽이네"/></label>
      <p className="text-sm text-muted">공간을 만들고 상대방에게 8자리 초대코드를 보내세요.</p>
      <ErrorText state={createState}/><button className={primary} disabled={creating}>{creating ? "만드는 중…" : "커플 공간 만들기"}</button>
    </form> : <form action={joinAction} className="space-y-4">
      <label className="block text-sm">초대코드<input name="code" required maxLength={9} autoComplete="off" autoCapitalize="characters" className={field + " font-mono uppercase tracking-widest"} placeholder="AB12CD34"/></label>
      <p className="text-sm text-muted">상대방이 보낸 8자리 초대코드를 입력하세요.</p>
      <ErrorText state={joinState}/><button className={primary} disabled={joining}>{joining ? "연결 중…" : "커플 연결하기"}</button>
    </form>}
  </div>;
}

export function InviteForm() {
  const [state, action, pending] = useActionState(issueInvite, initial);
  const [copied, setCopied] = useState("");
  const [copyError, setCopyError] = useState(false);
  const invite = state.invite;
  async function copy() {
    if (!invite) return;
    try { await navigator.clipboard.writeText(invite.code); setCopied(invite.code); setCopyError(false); }
    catch { setCopyError(true); }
  }
  return <div className="space-y-4">
    {invite && <div className="rounded-xl border border-gold bg-midnight p-4 text-center">
      <p className="text-xs text-muted">우리의 초대코드</p>
      <p className="my-3 select-all font-mono text-3xl tracking-[.15em] text-champagne">{invite.code}</p>
      <p className="text-xs text-muted">만료: {new Intl.DateTimeFormat("ko-KR", {dateStyle:"medium", timeStyle:"short", timeZone:"Asia/Seoul"}).format(new Date(invite.expiresAt))} (한국시간)</p>
      <button type="button" onClick={copy} className={secondary + " mt-4"}><Copy size={16}/>{copied === invite.code ? "복사 완료" : "초대코드 복사"}</button>
      {copyError && <p role="alert" className="mt-2 text-xs text-danger">코드를 직접 선택해 복사해 주세요.</p>}
    </div>}
    <form action={action} className="space-y-3"><ErrorText state={state}/><button className={primary} disabled={pending}>{pending ? "발급 중…" : invite ? "새 코드 발급하기" : "초대코드 발급하기"}</button></form>
    <p className="text-xs leading-relaxed text-muted">코드는 24시간 동안 한 번만 사용할 수 있습니다. 새 코드 발급 시 기존 코드는 무효화되며, 화면을 닫으면 다시 발급해야 합니다.</p>
    <button className={secondary} type="button" onClick={() => window.location.reload()}><RefreshCw size={16}/> 연결 상태 새로고침</button>
  </div>;
}

export function EventForm({year}: {year: number}) {
  const [state, action, pending] = useActionState(createEvent, initial);
  return <form action={action} className="space-y-4">
    <label className="block text-sm">시상식 연도<input className={field} type="number" name="year" defaultValue={year} min={2026} max={2200} required/></label>
    <label className="block text-sm">시상식 이름<input className={field} name="name" defaultValue={`${year} OUR AWARDS`} required maxLength={80}/></label>
    <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-3">
      <label className="block min-w-0 text-sm">공개 날짜<input className={field + " min-w-0"} type="date" name="date" defaultValue={`${year}-12-31`} required/></label>
      <label className="block min-w-0 text-sm">공개 시간 (KST)<input className={field.replace("px-4", "px-2") + " min-w-0"} type="time" name="time" defaultValue="22:00" required/></label>
    </div>
    <label className="flex items-start gap-3 text-sm leading-relaxed text-muted"><input type="checkbox" name="confirm" required className="mt-1 size-5 accent-gold"/> 공개 일시는 생성 후 변경할 수 없음을 확인합니다.</label>
    <ErrorText state={state}/><button className={primary} disabled={pending}>{pending ? "생성 중…" : "시상식 만들기"}</button>
  </form>;
}
