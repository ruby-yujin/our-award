import {describe,expect,it} from "vitest";
import {countdownDigits,getCountdown} from "../features/event/countdown";
describe("ceremony countdown",()=>{
  it("splits remaining time into days, hours, minutes and seconds",()=>{
    expect(getCountdown(90061000,0)).toEqual({days:1,hours:1,minutes:1,seconds:1,totalSeconds:90061});
  });
  it("rolls over accurately and never counts negative",()=>{
    expect(getCountdown(86400000,1).days).toBe(1);
    expect(getCountdown(86400000,1000)).toMatchObject({days:0,hours:23,minutes:59,seconds:59});
    expect(getCountdown(1000,1001).totalSeconds).toBe(0);
    expect(getCountdown(1000,999).totalSeconds).toBe(1);
    expect(getCountdown(NaN,0).totalSeconds).toBe(0);
  });
  it("pads numeric units, preserving three-digit days",()=>{
    expect(countdownDigits(2)).toEqual(["0","2"]);
    expect(countdownDigits(100)).toEqual(["1","0","0"]);
  });
});
