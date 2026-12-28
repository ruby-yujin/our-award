import { Brand } from "@/components/ui/brand";
export default function Onboarding() {
  return <main className="mx-auto max-w-[430px] p-6">
    <Brand small/>
    <h1 className="mt-12 text-2xl font-bold">우리의 공간 만들기</h1>
    <p className="mt-3 text-muted">커플 연결 API와 DB 마이그레이션이 구현되면 이용할 수 있습니다.</p>
    <div className="mt-6 rounded-xl border border-border bg-panel p-5"><p className="font-medium">개발 단계 2 예정</p><ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-muted"><li>닉네임 설정</li><li>초대 코드 생성·참여</li><li>시상식 공개 시각 확정</li></ul></div>
  </main>;
}
