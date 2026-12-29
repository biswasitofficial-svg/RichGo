import { supabase } from "./supabase-client.mjs";

export async function fetchRichGoRows(queryFactory,pageSize=250){
  const all=[];for(let from=0;;from+=pageSize){const result=await queryFactory().range(from,from+pageSize-1);if(result.error)return{data:null,error:result.error};const part=result.data||[];all.push(...part);if(part.length<pageSize)return{data:all,error:null};}
}
export const stableCreated=(table,ascending=false)=>()=>supabase.from(table).select("*").order("created_at",{ascending}).order("id",{ascending});
export function timedRead(work,ms=22000){
 let timer;return Promise.race([Promise.resolve().then(work),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error("Connection timed out")),ms);})]).finally(()=>clearTimeout(timer));
}
export function checked(result){if(result?.error)throw result.error;return result?.data??[];}
