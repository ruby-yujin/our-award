import { describe,it,expect } from "vitest";
import { awardInputSchema, awardError } from "../features/awards/validation";
const base={eventId:"10000000-0000-4000-8000-000000000001",category:"funny",entries:[1,2,3].map(()=>({title:"",reason:""})),intent:"draft"};
describe("P1 award input",()=>{
 it("accepts empty drafts",()=>expect(awardInputSchema.safeParse(base).success).toBe(true));
 it("rejects incomplete final submissions",()=>expect(awardInputSchema.safeParse({...base,intent:"submit"}).success).toBe(false));
 it("accepts exactly three complete entries",()=>expect(awardInputSchema.safeParse({...base,intent:"submit",entries:[1,2,3].map(()=>({title:" 순간 ",reason:" 기억 "}))}).success).toBe(true));
 it("rejects extra ranks or invalid category",()=>{expect(awardInputSchema.safeParse({...base,entries:[...base.entries,{title:"",reason:""}]}).success).toBe(false);expect(awardInputSchema.safeParse({...base,category:"unknown"}).success).toBe(false);});
 it("rejects text over limits",()=>expect(awardInputSchema.safeParse({...base,entries:[{title:"x".repeat(81),reason:""},...base.entries.slice(1)]}).success).toBe(false));
 it("rejects reasons over 100 chars",()=>expect(awardInputSchema.safeParse({...base,entries:[{title:"ok",reason:"x".repeat(101)},...base.entries.slice(1)]}).success).toBe(false));
 it("returns safe errors",()=>expect(awardError("internal database details")).not.toContain("internal"));
});
