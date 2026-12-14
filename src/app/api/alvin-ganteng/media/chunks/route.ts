import {createHmac, randomUUID, timingSafeEqual} from "node:crypto";
import {z} from "zod";
import {requireAdmin} from "@/lib/admin/server";
import {ApiError, database} from "@/lib/neon/server";
import {endpoint, readJson, result} from "@/lib/cms/http";
import {saveUploadedFile} from "@/lib/cms/upload";

export const maxDuration = 60;
const chunkSize = 2 * 1024 * 1024;
const metadata = z.object({name:z.string().min(1).max(200),type:z.enum(["image/jpeg","image/png","image/webp","application/pdf"]),size:z.number().int().positive().max(20*1024*1024)});
const signature = (payload:string) => createHmac("sha256",process.env.DATABASE_URL!).update(payload).digest("hex");
function decode(token:string,user:string){
 const [payload,mac]=token.split(".");
 if(!payload||!mac||!/^\w{64}$/.test(mac)||!timingSafeEqual(Buffer.from(mac),Buffer.from(signature(payload))))throw new ApiError("Upload expired. Try again.",400);
 const value=z.object({id:z.uuid(),user:z.string(),expires:z.number(),file:metadata}).parse(JSON.parse(Buffer.from(payload,"base64url").toString()));
 if(value.user!==user||value.expires<Date.now())throw new ApiError("Upload expired. Try again.",400);
 return {...value,prefix:`upload-chunks/${value.expires}/${value.user}/${value.id}/`};
}
export async function POST(request:Request){return endpoint(request,async()=>{
 const user=await requireAdmin();
 const body=await readJson(request);
 if(body.action==="begin"){
  const file=metadata.parse(body.file);
  if(file.type!=="application/pdf"&&file.size>10*1024*1024)throw new ApiError("Images can be up to 10 MB.",413);
  await database().query("delete from public.portfolio_media_objects where bucket='portfolio-media' and substring(path from '^upload-chunks/([0-9]{13})/')::bigint < $1",[Date.now()]);
  const payload=Buffer.from(JSON.stringify({id:randomUUID(),user:user.id,expires:Date.now()+30*60*1000,file})).toString("base64url");
  return result({token:`${payload}.${signature(payload)}`,chunkSize});
 }
 const upload=decode(z.string().max(2000).parse(body.token),user.id);
 const paths=Array.from({length:Math.ceil(upload.file.size/chunkSize)},(_,i)=>upload.prefix+String(i).padStart(2,"0"));
 if(body.action==="cancel"){
  await database().query("delete from public.portfolio_media_objects where bucket='portfolio-media' and path=any($1::text[])",[paths]);return result({ok:true});
 }
 if(body.action!=="finish")throw new ApiError("Invalid upload action.");
 const {rows}=await database().query<{path:string;body:Buffer}>("select path,body from public.portfolio_media_objects where bucket='portfolio-media' and path=any($1::text[]) order by path",[paths]);
 if(rows.length!==paths.length)throw new ApiError("Upload incomplete. Try again.");
 const bytes=Buffer.concat(rows.map(row=>row.body));
 if(bytes.length!==upload.file.size)throw new ApiError("Upload size mismatch.");
 const saved=await saveUploadedFile(new File([new Uint8Array(bytes)],upload.file.name,{type:upload.file.type}));
 await database().query("delete from public.portfolio_media_objects where bucket='portfolio-media' and path=any($1::text[])",[paths]);
 return result(saved,201);
});}
export async function PUT(request:Request){return endpoint(request,async()=>{
 const user=await requireAdmin();
 const url=new URL(request.url),upload=decode(z.string().max(2000).parse(request.headers.get("x-upload-token")),user.id);
 const index=z.coerce.number().int().min(0).max(Math.ceil(upload.file.size/chunkSize)-1).parse(url.searchParams.get("index"));
 if(Number(request.headers.get("content-length"))>chunkSize)throw new ApiError("Upload part too large.",413);
 const bytes=Buffer.from(await request.arrayBuffer());
 if(bytes.length!==Math.min(chunkSize,upload.file.size-index*chunkSize))throw new ApiError("Upload part size mismatch.");
 await database().query("insert into public.portfolio_media_objects(bucket,path,body) values('portfolio-media',$1,$2) on conflict(bucket,path) do update set body=excluded.body",[upload.prefix+String(index).padStart(2,"0"),bytes]);
 return result({ok:true});
});}
