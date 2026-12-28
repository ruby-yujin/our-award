import "server-only";
import { cache } from "react";
import { createClient } from "./server";

// React request/render-scoped cache only. Never store identity in a persistent or shared cache.
// A fresh request still calls Auth; RLS independently protects all database and Storage access.
export const getVerifiedUser=cache(async()=>{
  const db=await createClient();
  const {data:{user},error}=await db.auth.getUser();
  return {db,user:error?null:user};
});
