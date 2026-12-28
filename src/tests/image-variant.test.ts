import { describe,expect,it } from "vitest";
import sharp from "sharp";
import { createAwardThumbnail } from "../lib/media/award-image";
import { awardImageUrl,parseImageVariant,previewImageUrl } from "../lib/media/image-variant";

describe("private image variants",()=>{
  it("limits image sizes without enlarging originals",async()=>{
    const input=await sharp({create:{width:1600,height:900,channels:3,background:"#c9a35d"}}).webp().toBuffer();
    const preview=await sharp(await createAwardThumbnail(input,"preview")).metadata();
    const thumb=await sharp(await createAwardThumbnail(input,"thumb")).metadata();
    expect([preview.width,preview.height]).toEqual([640,360]);
    expect([thumb.width,thumb.height]).toEqual([256,144]);
    expect(thumb.format).toBe("webp");
    expect(thumb.exif).toBeUndefined();
    const small=await sharp({create:{width:40,height:20,channels:3,background:"#fff"}}).webp().toBuffer();
    expect((await sharp(await createAwardThumbnail(small,"thumb")).metadata()).width).toBe(40);
  });
  it("rejects arbitrary sizes and preserves original export",()=>{
    expect(parseImageVariant(null)).toBe("original");
    expect(parseImageVariant("thumb")).toBe("thumb");
    expect(parseImageVariant("3000")).toBeNull();
    const full=awardImageUrl("id","2026-12-28T12:00:00+00:00");
    expect(full).not.toContain("size=");
    expect(previewImageUrl(full,"preview")).toContain("size=preview");
    expect(previewImageUrl(awardImageUrl("id","now","thumb"),"preview")).toBe("/api/award-image/id?v=now&size=preview");
    expect(previewImageUrl("data:image/png;base64,abc","thumb")).toBe("data:image/png;base64,abc");
    expect(previewImageUrl("https://example.invalid/photo","thumb")).toBe("https://example.invalid/photo");
  });
});
