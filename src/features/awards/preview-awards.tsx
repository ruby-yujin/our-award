import { LockKeyhole } from "lucide-react";
import { awardCategories } from "./categories";
export function PreviewAwards() {
  return <section><h1 className="text-3xl font-bold">시상식</h1><p className="mt-2 text-sm text-muted">각 부문에서 TOP 3를 선택해 보세요.</p>
    <div className="mt-6 space-y-3">{awardCategories.map(({key,title,description},i)=><article key={key} className="rounded-xl border border-border bg-panel p-4"><h2 className="font-semibold">{title}</h2><p className="mt-1 text-sm text-muted">{description}</p><span className="mt-3 inline-block rounded-md bg-panel-raised px-2 py-1 text-xs text-gold">{i===1?"작성 완료":i===0?"2/3 작성":"0/3 작성"}</span></article>)}</div><div className="mt-5 flex items-center gap-2 text-sm text-champagne"><LockKeyhole size={16}/>공개 전에는 상대방 답변이 보이지 않습니다.</div>
  </section>;
}
