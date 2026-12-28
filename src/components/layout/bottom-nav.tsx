"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, Trophy, Award, Flag } from "lucide-react";
const tabs = [{href:"/home",label:"홈",Icon:House},{href:"/awards",label:"시상식",Icon:Trophy},{href:"/hall-of-fame",label:"명예의 전당",Icon:Award},{href:"/goals",label:"새해 목표",Icon:Flag}];
export function BottomNav({preview=false}: {preview?:boolean}) {
  const pathname=usePathname();
  return <nav aria-label="주요 메뉴" className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-panel pb-[env(safe-area-inset-bottom)]">
    <div className="mx-auto grid max-w-[540px] grid-cols-4 px-2">{tabs.map(({href,label,Icon})=>{
      const to=preview ? "/preview"+href : href;
      const active=pathname===to || pathname.startsWith(to+"/");
      return <Link key={href} href={to} aria-current={active?"page":undefined}
        className={"flex min-h-16 flex-col items-center justify-center gap-1 rounded-lg text-xs "+(active?"text-champagne":"text-muted")}>
        <Icon size={20} aria-hidden="true"/>{label}
      </Link>;
    })}</div>
  </nav>;
}
