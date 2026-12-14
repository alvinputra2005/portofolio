import { requireAdmin } from "@/lib/admin/server";
import { ApiError,database } from "@/lib/neon/server";
import { endpoint,result } from "@/lib/cms/http";
import {adminMediaUrl,type Media} from "@/lib/cms/media";
import {saveUploadedFile} from "@/lib/cms/upload";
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
 return result(await saveUploadedFile(file),201);
});}
