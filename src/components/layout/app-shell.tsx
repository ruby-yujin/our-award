import { LegalFooter } from "@/components/legal/legal-footer";
import { Brand } from "@/components/ui/brand";
import { BottomNav } from "./bottom-nav";
export function AppShell({children,preview=false}: {children:React.ReactNode;preview?:boolean}) {
  return <div className="mx-auto flex min-h-dvh max-w-[540px] flex-col px-5 pb-[calc(6rem+env(safe-area-inset-bottom))]">
    <header className="flex h-[76px] items-center justify-between border-b border-border"><Brand small/>{preview && <span className="rounded-md bg-panel-raised px-2 py-1 text-xs text-muted">PREVIEW</span>}</header>
    <main className="flex-1 py-6">{children}</main>
    <LegalFooter/>
    <BottomNav preview={preview}/>
  </div>;
}
