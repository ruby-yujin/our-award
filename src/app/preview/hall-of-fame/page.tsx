import { CertificateDownload,CertificatePreview } from "@/features/certificates/art";
import { certificateCategories } from "@/features/certificates/model";
import { Award } from "lucide-react";
export default function Page(){
  const art={year:2026,date:"2026년 12월 31일",title:"올해의 웃음상",english:"BEST COMEDY",recipient:"상대방",giver:"나",moment:"함께 웃었던 순간",message:"평범한 하루도 특별하게 만들어 줘서 고마워요. 내년에도 함께 웃어요."};
  return <section><p className="text-xs tracking-widest text-gold">2026 OUR AWARDS</p><h1 className="mt-2 text-3xl font-bold">명예의 전당</h1><p className="mt-2 text-muted">상장 디자인 미리보기 (예시 데이터)</p><div className="my-5 space-y-2">{certificateCategories.map(c=><div key={c.key} className="flex items-center gap-3 rounded-xl border border-border bg-panel p-4"><Award className="text-gold"/><span>{c.title}</span></div>)}</div><CertificatePreview art={art}/><div className="mt-3"><CertificateDownload art={art}/></div></section>;
}
