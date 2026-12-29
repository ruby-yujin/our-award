"use client";
import { useEffect,useState } from "react";
import { countdownDigits,getCountdown } from "./countdown";
import styles from "./flip-countdown.module.css";

function Digit({value,previous}:{value:string;previous:string}){
  const changed=value!==previous;
  return <span className={styles.tile} aria-hidden="true">
    <span className={styles.face}>{value}</span>
    {changed&&<span key={previous+":"+value} className={styles.animation}>
      <span className={`${styles.face} ${styles.oldBottom}`}>{previous}</span>
      <span className={`${styles.face} ${styles.flipTop}`}>{previous}</span>
      <span className={`${styles.face} ${styles.flipBottom}`}>{value}</span>
    </span>}
    <span className={styles.seam}/>
  </span>;
}

export function FlipCountdown({revealAt,initialNow}:{revealAt:string;initialNow:number}){
  const target=Date.parse(revealAt);
  // Use the exact same clock snapshot for SSR and initial hydration; subsequent
  // ticks recompute the absolute difference instead of decrementing a counter.
  const [frame,setFrame]=useState(()=>({current:getCountdown(target,initialNow),previous:getCountdown(target,initialNow)}));
  useEffect(()=>{
    function tick(){
      const next=getCountdown(target,Date.now());
      setFrame(prev=>next.totalSeconds===prev.current.totalSeconds?prev:{current:next,previous:prev.current});
    }
    const timer=window.setInterval(tick,250);
    window.addEventListener("focus",tick);
    document.addEventListener("visibilitychange",tick);
    return ()=>{window.clearInterval(timer);window.removeEventListener("focus",tick);document.removeEventListener("visibilitychange",tick);};
  },[target]);
  const {current,previous}=frame;
  const ended=current.totalSeconds===0;
  const units=[
    {label:"일",value:current.days,old:previous.days},
    {label:"시간",value:current.hours,old:previous.hours},
    {label:"분",value:current.minutes,old:previous.minutes},
    {label:"초",value:current.seconds,old:previous.seconds}
  ];
  return <section className={styles.panel+" mt-6 rounded-2xl"} aria-labelledby="ceremony-countdown-title">
    <h2 id="ceremony-countdown-title" className="text-center text-sm font-semibold text-champagne">{ended?"시상식이 시작되었습니다":"시상식까지 남은 시간"}</h2>
    <div className={styles.units} role="timer" aria-live="off" aria-label={`${current.days}일 ${current.hours}시간 ${current.minutes}분 ${current.seconds}초`}>
      {units.map(unit=>{
        const digits=countdownDigits(unit.value);
        const old=countdownDigits(unit.old,digits.length).slice(-digits.length);
        return <div className={styles.unit} key={unit.label} aria-hidden="true">
          <div className={styles.digits}>{digits.map((digit,i)=><Digit key={i} value={digit} previous={old[i]??digit}/>)}</div>
          <p className={styles.label}>{unit.label}</p>
        </div>;
      })}
    </div>
  </section>;
}
