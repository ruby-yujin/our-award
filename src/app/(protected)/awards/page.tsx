import { requireMembership } from "@/features/couple/require-membership";
import { AppShell } from "@/components/layout/app-shell";
export default async function Page() {
  await requireMembership();
  return <AppShell><h1 className="text-3xl font-bold">{({home:"홈",awards:"시상식",album:"추억 앨범",goals:"새해 목표"})["awards"]}</h1><p className="mt-4 text-muted">인증·멤버십 확인 완료. 이 메뉴의 데이터 연동은 개발 예정입니다.</p></AppShell>;
}
