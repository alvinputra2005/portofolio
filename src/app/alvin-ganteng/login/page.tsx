import {localAdminRequest} from "@/lib/admin/server";
import {databaseConfigured} from "@/lib/neon/server";
import {redirect} from "next/navigation";
import {LoginForm} from "@/components/admin/login";
import {Setup} from "@/components/admin/setup";
export default async function Page(){if(databaseConfigured()&&await localAdminRequest())redirect("/alvin-ganteng/konten/profile");return <div className="admin-login-page">{databaseConfigured()?<LoginForm/>:<Setup/>}</div>;}
