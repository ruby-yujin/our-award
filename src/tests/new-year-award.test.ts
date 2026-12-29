import { describe,it,expect } from "vitest";
import { newYearAwardInput,newYearAwardImageUrl } from "../features/goals/new-year-award-model";
const base={eventId:"11111111-1111-4111-8111-111111111111",title:" 상장 ",recipient:"수상자",speech:"감사합니다",intent:"submit"};
describe("new year award",()=>{
  it("accepts one complete award, trims and validates fields",()=>{
    expect(newYearAwardInput.parse(base).title).toBe("상장");
    for(const field of ["title","recipient","speech"])expect(newYearAwardInput.safeParse({...base,[field]:" "}).success).toBe(false);
    expect(newYearAwardInput.safeParse({...base,speech:"x".repeat(301)}).success).toBe(false);
    expect(newYearAwardInput.safeParse({...base,recipient:"x".repeat(41)}).success).toBe(false);
    expect(newYearAwardInput.safeParse({...base,title:"x".repeat(81)}).success).toBe(false);
  });
  it("accepts partial draft and does not expose a raw storage path",()=>{
    expect(newYearAwardInput.safeParse({...base,title:"",recipient:"",speech:"",intent:"draft"}).success).toBe(true);
    expect(newYearAwardImageUrl()).toBeUndefined();
    expect(newYearAwardImageUrl({id:"a",author_id:"b",title:"t",recipient:"r",speech:"s",state:"draft",updated_at:"2026-12-29",image_path:"private/path"})).toBe("/api/new-year-award-image/a?v=2026-12-29");
  });
});
