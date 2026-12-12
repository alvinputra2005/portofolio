import {redirect} from "next/navigation";
import {requireAdmin} from "@/lib/admin/server";
import {ApiError,databaseConfigured} from "@/lib/neon/server";
import {Setup} from "@/components/admin/setup";
import {AdminShell} from "@/components/admin/shell";
export default async function Layout({children}:{children:React.ReactNode}){
 if(!databaseConfigured())return <div className="admin-login-page"><Setup/></div>;
 let email:string|undefined;
 try{email=(await requireAdmin()).email;}catch(e){if(e instanceof ApiError&&e.status===401)redirect("/alvin-ganteng/login");return <div className="admin-login-page"><Setup message={e instanceof ApiError?e.message:"Connection unavailable."}/></div>;}
 return <AdminShell email={email}>{children}</AdminShell>;
}
