import Link from "next/link";

export function LegalFooter(){
  return <footer className="mt-5 border-t border-border pt-3 text-center">
    <nav aria-label="서비스 정책" className="flex flex-wrap items-center justify-center gap-x-2">
      <Link href="/terms" className="inline-flex min-h-11 items-center justify-center rounded-md px-3 text-xs text-muted hover:text-champagne">이용약관</Link>
      <span aria-hidden="true" className="h-3 w-px bg-border"/>
      <Link href="/privacy" className="inline-flex min-h-11 items-center justify-center rounded-md px-3 text-xs font-semibold text-champagne hover:text-ivory">개인정보처리방침</Link>
    </nav>
    <p className="mt-1 text-[11px] text-muted">© OUR AWARDS</p>
  </footer>;
}
