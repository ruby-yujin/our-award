export type CountdownParts={days:number;hours:number;minutes:number;seconds:number;totalSeconds:number};
export function getCountdown(targetMs:number,nowMs:number):CountdownParts{
  const totalSeconds=Number.isFinite(targetMs)&&Number.isFinite(nowMs)?Math.max(0,Math.ceil((targetMs-nowMs)/1000)):0;
  return {days:Math.floor(totalSeconds/86400),hours:Math.floor(totalSeconds/3600)%24,minutes:Math.floor(totalSeconds/60)%60,seconds:totalSeconds%60,totalSeconds};
}
export function countdownDigits(value:number,minDigits=2){
  return String(value).padStart(minDigits,"0").split("");
}
