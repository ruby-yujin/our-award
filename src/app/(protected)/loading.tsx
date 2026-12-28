import { AppShell } from "@/components/layout/app-shell";

export default function Loading(){
  return <AppShell>
    <div role="status" aria-live="polite" className="space-y-5 motion-safe:animate-pulse">
      <span className="sr-only">페이지를 불러오는 중입니다.</span>
      <div aria-hidden="true" className="space-y-2"><div className="h-3 w-24 rounded bg-panel-raised"/><div className="h-8 w-44 rounded bg-panel-raised"/></div>
      <div aria-hidden="true" className="space-y-4 rounded-2xl border border-border bg-panel p-5"><div className="h-4 w-36 rounded bg-panel-raised"/><div className="h-7 w-2/3 rounded bg-panel-raised"/><div className="h-2 w-full rounded bg-panel-raised"/></div>
      {[0,1,2].map(i=><div key={i} aria-hidden="true" className="flex items-center gap-4 rounded-2xl border border-border bg-panel p-4"><div className="size-12 rounded-full bg-panel-raised"/><div className="flex-1 space-y-2"><div className="h-4 w-1/2 rounded bg-panel-raised"/><div className="h-3 w-3/4 rounded bg-panel-raised"/></div></div>)}
    </div>
  </AppShell>;
}
