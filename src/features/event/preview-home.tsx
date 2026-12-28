import Link from "next/link";
import { Heart, LockKeyhole } from "lucide-react";
export function PreviewHome() {
  return <section>
    <h1 className="text-3xl font-bold">우리의 2026</h1><p className="mt-2 text-sm text-muted">샘플 커플 · 화면 개발용 데이터</p>
    <div className="relative mt-7 overflow-hidden rounded-2xl border border-gold bg-panel-raised p-5">
      <Heart className="absolute right-5 top-4 text-gold" size={38} strokeWidth={1.4}/>
      <p className="text-sm tracking-widest text-gold">2026.12.31 22:00</p><p className="mt-2 font-display text-6xl text-champagne">D-03</p>
      <p className="mt-3 flex items-center gap-2 text-sm"><LockKeyhole size={15}/> 공개 시각까지 비공개</p><Link href="/preview/awards" className="mt-5 inline-block font-medium text-gold">시상식 준비하기 →</Link>
    </div>
    <h2 className="mb-3 mt-7 text-lg font-bold">준비 현황</h2>
    <div className="space-y-3">{[{label:"나의 준비",done:2},{label:"상대방 준비",done:1}].map(({label,done})=><div key={label} className="rounded-xl border border-border bg-panel p-4"><div className="flex justify-between"><span>{label}</span><span className="text-sm text-gold">{done}/4</span></div><div className="mt-3 h-1.5 rounded-full bg-border"><div className="h-full rounded-full bg-gold" style={{width:`${done*25}%`}}/></div></div>)}</div>
    <p className="mt-5 text-xs text-muted">TV 모드 및 실제 서버 연동은 후속 단계에서 구현합니다.</p>
  </section>;
}
