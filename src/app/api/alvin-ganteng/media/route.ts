import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { requireAdmin } from "@/lib/admin/server";
import { ApiError,database,isTransientDatabaseError,retryDatabaseConnection } from "@/lib/neon/server";
import { endpoint,result } from "@/lib/cms/http";
import {adminMediaUrl,type Media} from "@/lib/cms/media";
import {cmsWrite} from "@/lib/cms/store";
import {imageUploadLimit} from "@/lib/cms/media-limits";
export async function GET(request:Request){
 return endpoint(request,async()=>{
  await requireAdmin();
  const {rows}=await database().query<Media>("select * from public.portfolio_media order by created_at desc,id limit 500");
  return result({media:rows.map(m=>({id:m.id,name:m.name,mime:m.mime,size:Number(m.size),created_at:m.created_at,url:adminMediaUrl(m.id)}))});
 });
}
export async function POST(request:Request){return endpoint(request,async()=>{
 await requireAdmin();if(Number(request.headers.get("content-length"))>21*1024*1024)throw new ApiError("The file is too large.",413);
 const form=await request.formData().catch(()=>{throw new ApiError("The upload was incomplete. Try uploading again.",400);});
 const file=form.get("file");if(!(file instanceof File)||!file.size)throw new ApiError("Select a file.");
 const ext:Record<string,string>={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","application/pdf":"pdf"};
 if(!ext[file.type])throw new ApiError("Use JPEG, PNG, WebP or PDF.");
 if(file.size>(file.type==="application/pdf"?20*1024*1024:imageUploadLimit))throw new ApiError("Images can be up to 10 MB and PDFs up to 20 MB.",413);
 const buffer=Buffer.from(await file.arrayBuffer());
 if(file.type==="application/pdf"){if(buffer.subarray(0,5).toString()!=="%PDF-")throw new ApiError("The PDF is invalid.");}
 else {try{const metadata=await sharp(buffer,{limitInputPixels:60000000}).metadata();if(!["jpeg","png","webp"].includes(metadata.format||"")||!metadata.width)throw new Error();if(`image/${metadata.format}`!==file.type)throw new Error();}catch{throw new ApiError("The image is invalid or its resolution is too high.");}}
 const id=randomUUID(),path=`${id}.${ext[file.type]}`;
 try {
  // Keep the same id on retry in case Neon committed before the connection dropped.
  await retryDatabaseConnection(()=>cmsWrite(async client=>{
   await client.query(`insert into public.portfolio_media_objects (bucket,path,body)
    values ('portfolio-media',$1,$2) on conflict (bucket,path) do nothing`,[path,buffer]);
   await client.query(`insert into public.portfolio_media (id,name,mime,size,private_path)
    values ($1,$2,$3,$4,$5) on conflict (id) do nothing`,[id,file.name.slice(0,200),file.type,file.size,path]);
  }));
 } catch(error) {
  const transient=isTransientDatabaseError(error);
  const code=(error as {code?: unknown} | null)?.code;
  console.warn("Media upload could not be saved", {
   transient, code: typeof code==="string" && /^[A-Z0-9_]{5,20}$/.test(code) ? code : undefined,
  });
  if(transient) throw new ApiError("Media storage is temporarily unavailable. Try uploading the same file again.",503);
  throw new ApiError("The file could not be saved to media storage. Try again.",500);
 }
 return result({ref:`media:${id}`,url:adminMediaUrl(id),id,name:file.name},201);
});}
