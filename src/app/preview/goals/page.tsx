import { Camera,Mail,LockKeyhole } from "lucide-react";
export default function Page(){
 return <section><p className="text-xs tracking-widest text-gold">2027 · OUR NEW YEAR</p><h1 className="mt-2 text-3xl font-bold">새해 목표</h1><p className="mt-2 text-sm text-muted">새해에 함께 이루고 싶은 것들을 이야기 나누고, 이미지로 저장하세요.</p><div className="mt-6 flex min-h-14 items-center justify-center gap-2 rounded-xl border border-gold/70 bg-panel-raised px-4 py-4 text-sm font-semibold text-champagne"><Camera size={20}/>사진 등록</div><div className="mt-6 rounded-xl border border-gold/50 bg-panel-raised p-5"><Mail className="text-gold"/><h2 className="mt-2 font-bold">새해에 전하는 편지</h2><p className="mt-3 flex gap-2 text-sm text-muted"><LockKeyhole size={16}/>시상식 공개 전까지 비공개</p></div></section>;
}
