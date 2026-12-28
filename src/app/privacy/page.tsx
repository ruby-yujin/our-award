import type { Metadata } from "next";
import { LegalDocument } from "@/components/legal/legal-document";

export const metadata:Metadata={title:"개인정보처리방침 | OUR AWARDS",description:"OUR AWARDS의 개인정보 처리 항목, 이용 목적 및 1년 보관 기간에 관한 안내입니다."};

export default function PrivacyPage(){
  return <LegalDocument title="개인정보처리방침">
    <p>OUR AWARDS는 커플의 소중한 기록과 개인정보를 보호하기 위해 필요한 범위에서 정보를 처리합니다. 본 방침은 현재 초기 서비스 기준입니다.</p>
    <section><h2>1. 처리하는 개인정보와 이용 목적</h2>
      <ul>
        <li>카카오 로그인: 카카오 계정 식별자, 제공에 동의한 이름·이메일·프로필 정보 중 실제 전달되는 항목, 서비스 계정 식별자 및 인증 세션 — 회원 식별과 로그인 유지.</li>
        <li>서비스 등록 정보: 닉네임, 커플 연결 정보, 시상식 일정, 답변, 사진, 수상작 및 상장 내용 — 커플 공간과 시상식 기능 제공.</li>
        <li>접속 과정에서 생성될 수 있는 접속 IP, 요청 및 오류 기록, 쿠키 등 — 서비스 보안과 장애 대응.</li>
      </ul>
      <p className="mt-2">서비스는 결제정보를 수집하지 않으며 카카오 계정의 비밀번호를 직접 수집하지 않습니다.</p>
    </section>
    <section><h2>2. 개인정보 보유 및 이용 기간</h2>
      <div className="my-3 rounded-xl border border-gold/60 bg-panel-raised p-4"><p className="text-xs text-gold">기본 보관 기간</p><p className="mt-1 text-2xl font-bold text-champagne">1년</p><ul className="mt-3"><li>회원·계정 정보: 최종 이용일부터 1년</li><li>시상식 답변, 사진, 상장 등 등록 정보: 등록일부터 1년</li></ul></div>
      <p>처리 목적이 달성되거나 보유 기간이 종료된 정보는 더 이상 보관하지 않는 것을 원칙으로 합니다. 관계 법령이 별도로 보존을 요구하는 경우 해당 정보는 필요한 기간 동안 분리하여 보관합니다. 인증 세션 및 인프라 로그의 실제 보존 기간은 각 서비스 설정에 따라 더 짧거나 별도 법정 기준이 적용될 수 있습니다.</p>
    </section>
    <section><h2>3. 개인정보의 파기</h2><p>파기 대상 정보는 데이터베이스 및 파일 저장소에서 삭제하는 방식으로 처리합니다. 현재 1년 만료에 따른 자동 파기 및 회원 탈퇴 기능은 구현 전이며, 기간 만료와 파기 대상 확인 및 실제 삭제 절차의 운영이 필요합니다. 이 안내만으로 데이터가 자동 삭제되는 것은 아닙니다.</p></section>
    <section><h2>4. 개인정보 공유 및 처리 위탁</h2><p>시상식 공개 조건을 충족한 기록은 연결된 상대방에게 제공됩니다. 불특정 다수에게 공개하거나 광고 판매 목적으로 개인정보를 제공하는 기능은 없습니다. 법령 또는 적법한 요청에 따른 제공은 관련 절차를 따릅니다.</p>
      <ul className="mt-2"><li>카카오: 소셜 로그인 및 인증 연동</li><li>Supabase: 계정 인증, 데이터베이스 및 사진 저장</li><li>Vercel: 웹서비스 호스팅 및 서버 실행</li></ul>
      <p className="mt-2">해외 클라우드 서비스 이용 과정에서 개인정보의 국외 처리 가능성이 있습니다. 실제 처리 국가·이전 항목·시점·방법 및 보호조치 등 상세 위탁·국외이전 사항은 프로젝트 설정과 계약 관계를 확인한 뒤 보완할 예정입니다.</p>
    </section>
    <section><h2>5. 개인정보 보호 조치 및 쿠키</h2><p>HTTPS, 로그인 인증, 데이터베이스 접근 권한 및 비공개 사진 저장소를 이용하여 접근을 제한합니다. 로그인 상태 유지를 위해 인증 쿠키를 사용합니다. 브라우저 설정에서 쿠키를 차단할 수 있으나 로그인 기능이 제한될 수 있습니다.</p></section>
    <section><h2>6. 이용자의 권리 및 문의</h2><p>이용자와 법정대리인은 개인정보 열람, 정정, 삭제, 처리정지 등 관계 법령에 따른 권리를 행사할 수 있습니다. 개인정보 관련 책임자 및 실제 문의·접수 연락처는 현재 미정이며 확정 후 이 페이지에 안내할 예정입니다.</p><p className="mt-2">개인정보 침해 상담 및 권리 구제는 <a href="https://privacy.kisa.or.kr/" target="_blank" rel="noopener noreferrer">개인정보침해 신고센터</a> 또는 <a href="https://www.kopico.go.kr/" target="_blank" rel="noopener noreferrer">개인정보 분쟁조정위원회</a>에서도 받을 수 있습니다.</p></section>
    <section><h2>7. 처리방침 변경</h2><p>개인정보 처리 내용이 변경되면 본 페이지에서 변경 사항과 시행일을 안내합니다.</p></section>
    <p className="rounded-xl border border-border bg-panel p-4 text-xs leading-relaxed">현재 기본 안내 버전입니다. 운영자 연락처, 자동 파기 및 국외이전 세부 고지는 정식 서비스 운영 전 보완이 필요합니다.</p>
  </LegalDocument>;
}
