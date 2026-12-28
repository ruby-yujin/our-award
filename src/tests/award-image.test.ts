import { describe,it,expect } from "vitest";
import sharp from "sharp";
import { sanitizeAwardImage,MAX_IMAGE_BYTES } from "../lib/media/award-image";
describe("award image validation",()=>{
 it("sanitizes real PNG into WebP without metadata",async()=>{
   const input=await sharp({create:{width:20,height:30,channels:3,background:"#c9a35d"}}).png().toBuffer();
   const result=await sanitizeAwardImage(input);
   const meta=await sharp(result).metadata();
   expect(meta.format).toBe("webp");expect(meta.width).toBe(20);expect(meta.exif).toBeUndefined();
 });
 it("rejects non-image and oversized content",async()=>{
   await expect(sanitizeAwardImage(Buffer.from("fake image"))).rejects.toThrow();
   await expect(sanitizeAwardImage(Buffer.alloc(MAX_IMAGE_BYTES+1))).rejects.toThrow("IMAGE_SIZE");
 });
});
