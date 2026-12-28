import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Brand } from "@/components/ui/brand";
import { LegalFooter } from "./legal-footer";

export const policyDate="2026-12-28";

export function LegalDocument({title,children}:{title:string;children:React.ReactNode}){
  return <div className="mx-auto flex min-h-dvh max-w-[680px] flex-col px-5 pb-8 pt-6 sm:px-8">
    <header className="flex items-center justify-between border-b border-border pb-4">
      <Link href="/" className="inline-flex min-h-11 items-center gap-1 text-sm text-muted"><ChevronLeft size={18} aria-hidden="true"/> 서비스로 돌아가기</Link>
      <Brand small/>
    </header>
    <main className="flex-1 py-8">
      <h1 className="text-3xl font-bold leading-tight">{title}</h1>
      <p className="mt-2 text-xs text-muted">시행일: <time dateTime={policyDate}>2026년 12월 28일</time></p>
      <div className="mt-7 space-y-6 text-sm leading-7 text-muted [&_h2]:mb-2 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-champagne [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5 [&_a]:text-champagne [&_a]:underline">{children}</div>
    </main>
    <LegalFooter/>
  </div>;
}
