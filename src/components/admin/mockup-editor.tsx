"use client";
import dynamic from "next/dynamic";
import {useCallback,useEffect,useRef,useState} from "react";
import type Konva from "konva";
import {makeDesign,designSchema,normalizeDesign,type MockupDesign} from "@/lib/mockup/model";
import {mockupExportPixelRatio} from "@/lib/mockup/quality";
import {imageUploadLimit} from "@/lib/cms/media-limits";
import {localized,mediaIds,projectDisplayName,type ContentEntry} from "@/lib/cms/model";
import {api,assetUrl} from "./api";
import {MockupSettings} from "./mockup-settings";
import {imageAccent,useMockupAsset} from "./mockup-assets";
const Canvas=dynamic(()=>import("./mockup-canvas"),{ssr:false,loading:()=> <div className="admin-empty">Preparing canvas…</div>});
type Saved={id:string;project_id:string;design:MockupDesign;updated_at:string};

async function coverFile(canvas: HTMLCanvasElement) {
 const encode = (type: string, quality?: number) =>
  new Promise<Blob | null>(resolve => canvas.toBlob(resolve, type, quality));
 const png = await encode("image/png");
 if (png && png.size <= imageUploadLimit) {
  return new File([png], "cover-mockup.png", {type: png.type});
 }
 for (const quality of [.94, .85, .72]) {
  const webp = await encode("image/webp", quality);
  if (!webp || webp.type !== "image/webp") break;
  if (webp.size <= imageUploadLimit) {
   return new File([webp], "cover-mockup.webp", {type: webp.type});
  }
 }
 throw new Error("The cover exceeds 10 MB. Try using smaller mockup images.");
}
export function MockupEditor({project,embedded=false,onAttach,onBusyChange,onDirtyChange}:{project:ContentEntry;embedded?:boolean;onAttach?:(ref:string,slot:number)=>Promise<void>;onBusyChange?:(busy:boolean)=>void;onDirtyChange?:(dirty:boolean)=>void}){
 const[design,setDesign]=useState(()=>{const data=localized(project.draft,"en");const value=makeDesign("phone",projectDisplayName(project.id,String(data.title||"")),String(data.description||""),String(data.logo||""),[],"#0074B5");value.showcase.subtitle=(data.category?`${String(data.category)} Application`:value.showcase.subtitle).slice(0,100);value.showcase.prototypeUrl=String(data.url||"");return value;});
 const[loadingSaved,setLoadingSaved]=useState(true);
 const[selected,setSelected]=useState<string|null>(null),[saved,setSaved]=useState<Saved|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const stage=useRef<Konva.Stage|null>(null);
 const [initialDesign,setInitialDesign]=useState(design);
 const logo=design.nodes.find(node=>node.type==="logo")?.asset||"";
 const logoImage=useMockupAsset(logo);
 useEffect(()=>{
  if(loadingSaved||saved||!logoImage||design!==initialDesign)return;
  let active=true;
  void logoImage.decode().then(()=>{
   if(!active)return;
   const accent=imageAccent(logoImage);
   if(accent===design.accent)return;
   const next={...design,accent,nodes:design.nodes.map(node=>node.type==="decoration"?{...node,color:accent}:node)};
   setInitialDesign(next);setDesign(next);
  }).catch(()=>{});
  return()=>{active=false;};
 },[logoImage,loadingSaved,saved,design,initialDesign]);
 const ready=useCallback((value:Konva.Stage|null)=>{stage.current=value;},[]);
 const selectedNode=design.nodes.some(node=>node.id===selected)?selected:null;
 const dirty=JSON.stringify(design)!==JSON.stringify(saved?.design||initialDesign);
 useEffect(()=>{onBusyChange?.(busy);},[busy,onBusyChange]);
 useEffect(()=>{onDirtyChange?.(dirty);},[dirty,onDirtyChange]);
 useEffect(()=>()=>{onBusyChange?.(false);onDirtyChange?.(false);},[onBusyChange,onDirtyChange]);
 const openSaved=useCallback((value:Saved)=>{
  const parsed=normalizeDesign(value.design);
  const editable={...parsed,nodes:parsed.nodes.map(node=>node.type==="screenshot"?{...node,locked:false}:node.type==="title"?{...node,text:projectDisplayName(project.id,node.text)}:node)};
  setSaved({...value,design:editable});setDesign(editable);setSelected(null);
 },[project.id]);
 useEffect(()=>{let active=true;api<{designs:Saved[]}>(`/mockups?project=${encodeURIComponent(project.id)}`).then(r=>{if(active){if(r.designs[0])openSaved(r.designs[0]);}}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoadingSaved(false);});return()=>{active=false;};},[project.id,openSaved]);
 useEffect(()=>{if(!dirty)return;const warn=(e:BeforeUnloadEvent)=>e.preventDefault();window.addEventListener("beforeunload",warn);return()=>window.removeEventListener("beforeunload",warn);},[dirty]);
 async function save(){setError("");const value=designSchema.parse(design);const r=await api<{design:Saved}>("/mockups",{method:"POST",body:JSON.stringify({...(saved?{id:saved.id,expected:saved.updated_at}:{}),projectId:project.id,design:value})});setSaved(r.design);return r.design;}
 async function perform(fn:()=>Promise<unknown>){setBusy(true);setError("");setNotice("");try{await fn();}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 async function exportCover(){if(!stage.current)throw new Error("The canvas is still loading.");const shots=design.nodes.filter(n=>n.type==="screenshot");if(shots.length!==2||shots.some(n=>!n.asset))throw new Error("Upload an image for each mockup.");await document.fonts.ready;
  const ids=mediaIds(design);await Promise.all(ids.map(id=>new Promise<void>((resolve,reject)=>{const image=new Image();image.crossOrigin="anonymous";image.onload=()=>resolve();image.onerror=()=>reject(new Error("An image is still loading. Try again when the preview is complete."));image.src=assetUrl(`media:${id}`);})));
  const canvas=stage.current;
  for(let attempt=0;attempt<50;attempt++){const ready=design.nodes.filter(n=>n.asset).every(n=>Boolean(((canvas.findOne(`#${n.id}`) as Konva.Group|undefined)?.findOne("Image") as Konva.Image|undefined)?.image()));const rendered=canvas.find((node:Konva.Node)=>node.getAttr("deviceRenderReady")===false||node.getAttr("qrReady")===false||node.getAttr("cityPhotoReady")===false).length===0;if(ready&&rendered)break;if(attempt===49)throw new Error("The preview is still loading.");await new Promise(resolve=>setTimeout(resolve,100));}
  const transform=canvas.find("Transformer");const emptyLogos=design.nodes.filter(n=>n.type==="logo"&&!n.asset).map(n=>canvas.findOne(`#${n.id}`)).filter(Boolean) as Konva.Node[];
  const layer=canvas.getLayers()[0];
  if(!layer)throw new Error("The canvas is still loading.");
  const previousScale=canvas.scale();
  const ratio=mockupExportPixelRatio,tileSize=600;
  const output=document.createElement("canvas");
  output.width=design.width*ratio;
  output.height=design.height*ratio;
  const context=output.getContext("2d",{willReadFrequently:true});
  if(!context)throw new Error("The export canvas is unavailable.");
  try {
   [...transform,...emptyLogos].forEach(node=>node.hide());
   canvas.scale({x:1,y:1});
   try {
    // Keep intermediate canvases below common GPU texture limits.
    for(let y=0;y<design.height;y+=tileSize)for(let x=0;x<design.width;x+=tileSize){
     const tile=layer.toCanvas({x,y,width:Math.min(tileSize,design.width-x),height:Math.min(tileSize,design.height-y),pixelRatio:ratio});
     context.drawImage(tile,x*ratio,y*ratio);
     tile.width=0;
     tile.height=0;
    }
   } finally {
    canvas.scale(previousScale);
    [...transform,...emptyLogos].forEach(node=>node.show());
    canvas.batchDraw();
   }
   const alpha=context.getImageData(output.width/2,output.height/2,1,1).data[3];
   if(!alpha)throw new Error("The export was empty. Try again when the preview is complete.");
   return await coverFile(output);
  } finally {
   output.width=0;
   output.height=0;
  }
 }
 async function attach(){const slot=0;await save();const file=await exportCover();const form=new FormData();form.set("file",file);const uploaded=await api<{ref:string}>("/media",{method:"POST",body:form});if(onAttach){await onAttach(uploaded.ref,slot);setNotice("Mockup saved to the draft gallery. Return to project details to publish it.");return;}const{entries}=await api<{entries:ContentEntry[]}>("/entries?kind=project");const fresh=entries.find(e=>e.id===project.id);if(!fresh)throw new Error("Project not found.");const photos=Array.from({length:4},(_,i)=>(fresh.draft.id.photos as (string|null)[])[i]||null);photos[slot]=uploaded.ref;await api(`/entries/${project.id}`,{method:"PATCH",body:JSON.stringify({draft:{...fresh.draft,id:{...fresh.draft.id,photos}},expected:fresh.updated_at})});setNotice("Mockup saved to the draft gallery. Publish the project when it is ready.");}
 return <>{!embedded&&<h1 className="sr-only">Editor mockup</h1>}
 {error&&<p className="admin-error" role="alert">{error}</p>}{notice&&<p className="admin-success" role="status">{notice}</p>}
 <div className="admin-mockup-workspace"><section className="admin-mockup-stage"><Canvas design={design} onChange={d=>{if(!loadingSaved)setDesign(d);}} selected={selectedNode} onSelect={setSelected} onReady={ready}/></section>
 <MockupSettings design={design} onChange={setDesign} busy={busy||loadingSaved}/></div>
 <div className="admin-form-actions admin-mockup-actions"><button type="button" className="admin-button publish" disabled={busy||loadingSaved} onClick={()=>void perform(attach)}>{busy?"Processing?":"Attach to project"}</button></div></>;
}
