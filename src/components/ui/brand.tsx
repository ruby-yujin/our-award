import { Heart, Sparkle } from "lucide-react";
import Link from "next/link";
export function Brand({small = false}: {small?: boolean}) {
  return <Link href="/" aria-label="OUR AWARDS 홈" className={small ? "flex items-center gap-2 text-champagne" : "flex flex-col items-center text-center text-champagne"}>
    <span className={small ? "relative inline-flex" : "relative inline-flex mb-8"} aria-hidden="true">
      <Heart size={small ? 26 : 88} strokeWidth={1.4}/>
      <Sparkle className="absolute left-1/2 -translate-x-1/2 -top-2 bg-midnight" size={small ? 13 : 29} strokeWidth={1.3}/>
    </span>
    <span className={small ? "font-display text-2xl tracking-wide" : "font-display text-6xl leading-[0.9] tracking-tight"}>{small ? "OUR AWARDS" : <>OUR<br/>AWARDS</>}</span>
  </Link>;
}
