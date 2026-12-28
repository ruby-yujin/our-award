import { describe, expect, it } from "vitest";
import { canEditGoal,goalInput,goalProgress,letterInput,type Goal } from "../features/goals/model";
const eventId="11111111-1111-4111-8111-111111111111";
const goal:Goal={id:"g",author_id:"a",kind:"shared",title:"Travel",target_date:null,completed_at:null,created_at:"2026-12-28"};
describe("P3 goals",()=>{
 it("validates title, calendar date and explicit completion",()=>{
   const create={operation:"create",eventId,kind:"shared",title:" Trip ",targetDate:"2027-02-28"};
   expect(goalInput.parse(create)).toMatchObject({title:"Trip"});
   expect(goalInput.safeParse({...create,targetDate:"2027-02-30"}).success).toBe(false);
   expect(goalInput.safeParse({...create,title:" ".repeat(10)}).success).toBe(false);
   expect(goalInput.safeParse({...create,title:"x".repeat(101)}).success).toBe(false);
   expect(goalInput.safeParse({operation:"complete",eventId,goalId:eventId,completed:false}).success).toBe(true);
 });
 it("calculates progress and distinguishes personal ownership",()=>{
   expect(goalProgress([])).toEqual({completed:0,total:0,percent:0});
   expect(goalProgress([goal,{...goal,completed_at:"2027-01-01"}])).toEqual({completed:1,total:2,percent:50});
   expect(canEditGoal(goal,"b")).toBe(true);
   expect(canEditGoal({...goal,kind:"personal"},"b")).toBe(false);
   expect(canEditGoal({...goal,kind:"personal"},"a")).toBe(true);
 });
 it("allows empty drafts but not empty submissions or oversized letters",()=>{
   expect(letterInput.safeParse({eventId,body:"  ",intent:"draft"}).success).toBe(true);
   expect(letterInput.safeParse({eventId,body:"  ",intent:"submit"}).success).toBe(false);
   expect(letterInput.safeParse({eventId,body:"a".repeat(601),intent:"submit"}).success).toBe(false);
 });
});
