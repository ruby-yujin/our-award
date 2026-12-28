"use client";
import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
export function KakaoButton({configured}: {configured: boolean}) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  async function login() {
    setPending(true); setMessage("");
    try {
      const supabase = createClient();
      const {error} = await supabase.auth.signInWithOAuth({
        provider: "kakao",
        options: {redirectTo: new URL("/auth/callback", window.location.origin).toString()},
      });
      if (error) throw error;
    } catch {
      setMessage("로그인을 시작하지 못했어요. 카카오 및 Supabase 설정을 확인해주세요.");
      setPending(false);
    }
  }
  return <div>
    <button type="button" onClick={login} disabled={!configured || pending}
      className="flex min-h-13 w-full items-center justify-center gap-3 rounded-xl bg-kakao px-4 py-3 font-bold text-midnight disabled:cursor-not-allowed disabled:opacity-50">
      <MessageCircle size={22} fill="currentColor"/> {pending ? "연결 중…" : "카카오로 계속하기"}
    </button>
    {message && <p role="alert" className="mt-3 text-sm text-danger">{message}</p>}
  </div>;
}
