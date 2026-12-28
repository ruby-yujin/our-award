import { describe,expect,it } from "vitest";
import { certificateInput,validCertificate,type Certificate,type Candidate } from "../features/certificates/model";
const id="31000000-0000-4000-8000-000000000001";
const revision="2026-12-28T12:00:00.123456+00:00";
const base={eventId:id,category:"funny",entryId:id,sourceUpdatedAt:revision,title:"",message:"고마워요"};
describe("certificate input",()=>{
  it("accepts regular and special certificates",()=>{
    expect(certificateInput.safeParse(base).success).toBe(true);
    expect(certificateInput.safeParse({...base,category:"special",entryId:null,sourceUpdatedAt:null,title:"특별한 상"}).success).toBe(true);
  });
  it("rejects missing or invalid source and overlong message",()=>{
    for(const delta of [{entryId:null},{sourceUpdatedAt:null},{category:"special"},{message:" "},{message:"가".repeat(301)},{category:"unknown"}])
      expect(certificateInput.safeParse({...base,...delta}).success).toBe(false);
  });
  it("invalidates a certificate when its selected entry revision changes",()=>{
    const cert={category_key:"funny",entry_id:id,source_updated_at:revision} as Certificate;
    const entry={id,updated_at:revision} as Candidate;
    expect(validCertificate(cert,[entry])).toBe(true);
    expect(validCertificate(cert,[{...entry,updated_at:"2026-12-29T00:00:00Z"}])).toBe(false);
    expect(validCertificate(cert,[])).toBe(false);
    expect(validCertificate({...cert,category_key:"special"},[])).toBe(true);
  });
});
