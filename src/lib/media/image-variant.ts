// Keep original URL stable for the certificate export. Only deliver smaller
// variants to previews. Cannot turn a protected URL into a public CDN URL.
export type ImageVariant="original"|"preview"|"thumb";
export function parseImageVariant(value:string|null):ImageVariant|null{
  if(value===null||value==="original")return "original";
  return value==="preview"||value==="thumb"?value:null;
}
export function awardImageUrl(id:string,updatedAt:string,variant:ImageVariant="original"){
  return "/api/award-image/"+id+"?v="+encodeURIComponent(updatedAt)+(variant==="original"?"":"&size="+variant);
}
export function previewImageUrl(url:string,variant:Exclude<ImageVariant,"original">){
  // Only our internal protected endpoint. Other URLs (e.g. local data/blob previews) are unchanged.
  if(!url.startsWith("/api/award-image/"))return url;
  const base=new URL(url,"https://our-awards.invalid");
  base.searchParams.set("size",variant);
  return base.pathname+base.search;
}
