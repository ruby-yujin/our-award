"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { nicknameSchema, coupleNameSchema, inviteSchema, eventSchema, seoulRevealAt, actionError, type FormState } from "./validation";

async function authenticated() {
  const db = await createClient();
  const { data: { user }, error } = await db.auth.getUser();
  if (error || !user) redirect("/login");
  return { db, user };
}

export async function saveProfile(_: FormState, form: FormData): Promise<FormState> {
  const { db } = await authenticated();
  const parsed = nicknameSchema.safeParse(form.get("nickname"));
  if (!parsed.success) return { error: "닉네임은 1~40자로 입력해 주세요." };
  const { error } = await db.rpc("bootstrap_profile", { p_nickname: parsed.data });
  if (error) return actionError(error.message);
  revalidatePath("/onboarding");
  redirect("/onboarding");
}

export async function createCouple(_: FormState, form: FormData): Promise<FormState> {
  const { db } = await authenticated();
  const parsed = coupleNameSchema.safeParse(form.get("name"));
  if (!parsed.success) return { error: "커플 이름은 1~60자로 입력해 주세요." };
  const { error } = await db.rpc("create_couple", { p_name: parsed.data });
  if (error) return actionError(error.message);
  revalidatePath("/home");
  redirect("/home");
}

export async function joinCouple(_: FormState, form: FormData): Promise<FormState> {
  const { db } = await authenticated();
  const parsed = inviteSchema.safeParse(form.get("code"));
  if (!parsed.success) return { error: "8자리 초대코드를 입력해 주세요." };
  const { data, error } = await db.rpc("accept_invite", { p_secret: parsed.data });
  if (error) return actionError(error.message);
  if (data?.[0]?.status !== "OK") return actionError(data?.[0]?.status);
  revalidatePath("/home");
  redirect("/home");
}

export async function issueInvite(): Promise<FormState> {
  const { db, user } = await authenticated();
  const { data: member, error: memberError } = await db.from("couple_members").select("couple_id,slot").eq("user_id", user.id).maybeSingle();
  if (memberError || !member || member.slot !== 1) return actionError("NOT_MEMBER");
  const { data, error } = await db.rpc("issue_invite", { p_couple_id: member.couple_id });
  if (error) return actionError(error.message);
  const invite = data?.[0];
  if (!invite?.code || !invite?.expires_at) return actionError();
  // Raw tokens are not stored in the client or returned; only the short code.
  return { invite: { code: invite.code, expiresAt: invite.expires_at } };
}

export async function createEvent(_: FormState, form: FormData): Promise<FormState> {
  const { db, user } = await authenticated();
  const parsed = eventSchema.safeParse({ year: form.get("year"), name: form.get("name"), date: form.get("date"), time: form.get("time") });
  if (!parsed.success) return actionError("INVALID_INPUT");
  const { year, name, date, time } = parsed.data;
  const revealAt = seoulRevealAt(date, time);
  if (!revealAt || new Date(revealAt).getTime() <= Date.now() || Number(date.slice(0, 4)) !== year) return { error: "시상식 연도에 해당하는 미래 공개 일시를 입력해 주세요." };
  if (form.get("confirm") !== "on") return { error: "공개 일시는 변경할 수 없음을 확인해 주세요." };
  const { data: member, error: memberError } = await db.from("couple_members").select("couple_id,slot").eq("user_id", user.id).maybeSingle();
  if (memberError || !member || member.slot !== 1) return actionError("NOT_MEMBER");
  const { error } = await db.rpc("create_event", { p_couple_id: member.couple_id, p_season_year: year, p_name: name, p_reveal_at: revealAt, p_timezone: "Asia/Seoul" });
  if (error) return actionError(error.code === "23505" ? error.code : error.message);
  revalidatePath("/home");
  redirect("/home");
}

export async function signOut() {
  const { db } = await authenticated();
  const { error } = await db.auth.signOut({ scope: "local" });
  if (error) redirect("/home?error=logout");
  redirect("/login");
}
