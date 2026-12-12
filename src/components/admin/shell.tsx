"use client";
import {AdminLink as Link} from "./link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ExternalLink,LogOut,Menu } from "lucide-react";
import { definitions } from "@/lib/cms/model";
import {adminMenuKinds} from "@/lib/admin/navigation";
import { api } from "./api";
export function AdminShell({children,email}:{children:React.ReactNode;email?:string}) {
 const path=usePathname();const[open,setOpen]=useState(false);const[error,setError]=useState("");
 async function logout(){try{await api("/auth",{method:"DELETE"});window.location.assign("/alvin-ganteng/login");}catch(e){setError((e as Error).message);}}
 if(path.replace(/\/$/,"")==="/alvin-ganteng/preview")return children;
 return <div className="admin-shell"><button className="admin-menu" onClick={()=>setOpen(!open)} aria-label="Studio menu"><Menu size={22}/></button><aside className={`admin-sidebar${open?" is-open":""}`}>
 <Link className="admin-brand" href="/alvin-ganteng/konten/profile">alvin<span>.</span><small>PORTFOLIO STUDIO</small></Link>
 <nav aria-label="Studio navigation">
 {adminMenuKinds.map(kind=><Link onClick={()=>setOpen(false)} key={kind} href={`/alvin-ganteng/konten/${kind}`} aria-current={path.includes(`/konten/${kind}`)?"page":undefined} className={path.includes(`/konten/${kind}`)?"active":""}>{definitions[kind].label}</Link>)}</nav>
 <div className="admin-sidebar-bottom"><a href="/" target="_blank" rel="noreferrer"><ExternalLink size={16}/>View portfolio</a>{email&&<><small>{email}</small><button onClick={logout}><LogOut size={16}/>Sign out</button></>}{error&&<p role="alert">{error}</p>}</div></aside>
 <main className="admin-main">{children}</main></div>;
}
