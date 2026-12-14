export const base = "/api/alvin-ganteng";
export async function api<T = Record<string, unknown>>(path:string,options:RequestInit={}):Promise<T> {
  if(path.replace(/\/$/,"")==="/media"&&options.body instanceof FormData){
    const file=options.body.get("file");
    if(file instanceof File&&file.size>3*1024*1024){
      const {token,chunkSize}=await api<{token:string;chunkSize:number}>("/media/chunks",{method:"POST",body:JSON.stringify({action:"begin",file:{name:file.name,type:file.type,size:file.size}})});
      try {
        for(let offset=0,index=0;offset<file.size;offset+=chunkSize,index++)await api(`/media/chunks?index=${index}`,{method:"PUT",headers:{"Content-Type":"application/octet-stream","x-upload-token":token},body:file.slice(offset,offset+chunkSize)});
        return await api<T>("/media/chunks",{method:"POST",body:JSON.stringify({action:"finish",token})});
      }catch(error){await api("/media/chunks",{method:"POST",body:JSON.stringify({action:"cancel",token})}).catch(()=>{});throw error;}
    }
  }
  // Match Next's trailingSlash setting and avoid a redirect for every API call.
  const queryIndex=path.indexOf("?"),pathname=queryIndex<0?path:path.slice(0,queryIndex),query=queryIndex<0?"":path.slice(queryIndex);
  const response=await fetch(`${base}${pathname.endsWith("/")?pathname:`${pathname}/`}${query}`,{...options,headers:{...(options.body instanceof FormData?{}:{"Content-Type":"application/json"}),...options.headers}});
  const data=await response.json();
  if(!response.ok) throw new Error([data.error,...(data.details||[])].join("\n"));
  return data as T;
}
export function assetUrl(ref:string) { return ref.startsWith("media:") ? `${base}/media/${ref.slice(6)}/` : ref; }
export function renewMediaImage(image:HTMLImageElement,ref:string){if(image.dataset.renewed==="true")return;image.dataset.renewed="true";image.src=assetUrl(ref);}
