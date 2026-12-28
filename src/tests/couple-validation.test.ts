import { describe, expect, it } from "vitest";
import { nicknameSchema, coupleNameSchema, inviteSchema, seoulRevealAt, actionError } from "../features/couple/validation";
describe("onboarding validation", () => {
  it("trims nicknames and rejects blanks", () => {
    expect(nicknameSchema.parse(" 자몽 ")).toBe("자몽");
    expect(nicknameSchema.safeParse(" ").success).toBe(false);
    expect(nicknameSchema.safeParse("a".repeat(41)).success).toBe(false);
  });
  it("limits couple names", () => {
    expect(coupleNameSchema.safeParse("x".repeat(61)).success).toBe(false);
    expect(coupleNameSchema.parse(" 우리 ")).toBe("우리");
  });
  it("normalizes 8 digit hex invite codes", () => {
    expect(inviteSchema.parse(" ab12-cd34 ")).toBe("AB12CD34");
    expect(inviteSchema.safeParse("XYZ12345").success).toBe(false);
  });
  it("converts Korean date/time to UTC without machine timezone dependence", () => {
    expect(seoulRevealAt("2026-12-31","22:00")).toBe("2026-12-31T13:00:00.000Z");
    expect(seoulRevealAt("2026-02-30","22:00")).toBeNull();
    expect(seoulRevealAt("2026-12-31","24:00")).toBeNull();
  });
  it("does not expose database errors", () => {
    expect(actionError("secret internals").error).not.toContain("secret internals");
    expect(actionError("INVITE_INVALID").error).toContain("만료");
  });
});
