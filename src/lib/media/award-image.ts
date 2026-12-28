import sharp from "sharp";
export const MAX_IMAGE_BYTES=900*1024;
export async function sanitizeAwardImage(input:Buffer) {
  if(!input.length||input.length>MAX_IMAGE_BYTES)throw Error("IMAGE_SIZE");
  const image=sharp(input,{limitInputPixels:20_000_000,failOn:"error",animated:false});
  const meta=await image.metadata();
  if(!meta.format||!["jpeg","png","webp"].includes(meta.format)||(meta.pages??1)>1)throw Error("IMAGE_TYPE");
  const output=await image.rotate().resize({width:1600,height:1600,fit:"inside",withoutEnlargement:true}).webp({quality:80}).toBuffer();
  if(output.length>3*1024*1024)throw Error("IMAGE_SIZE");
  return output;
}

export async function createAwardThumbnail(input:Buffer,variant:"preview"|"thumb"){
  const size=variant==="thumb"?256:640;
  return sharp(input,{limitInputPixels:20_000_000,failOn:"error",animated:false})
    .rotate().resize({width:size,height:size,fit:"inside",withoutEnlargement:true})
    .webp({quality:variant==="thumb"?72:78}).toBuffer();
}
